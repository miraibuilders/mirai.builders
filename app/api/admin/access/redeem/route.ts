export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { adminInvite } from '@/db/schema/auth';
import { lbAdminIpAllowlist } from '@/db/schema/leadbot';
import { getRequestIp, maskEmail } from '@/lib/admin/ip';
import {
  generateTemporaryPassword,
  hashInviteToken,
  provisionAdminUser,
  sendAdminCredentialsEmail,
} from '@/lib/admin/invites';
import { writeAudit } from '@/lib/leadbot/audit';

const redeemSchema = z.object({
  token: z.string().trim().min(20).max(200),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = redeemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid access link' }, { status: 400 });
  }

  const ipAddress =
    getRequestIp(req.headers) ||
    (process.env.NODE_ENV === 'development' ? '127.0.0.1' : null);
  if (!ipAddress) {
    return NextResponse.json(
      { error: 'Unable to determine your public IP address. Open this link from a normal browser connection.' },
      { status: 400 }
    );
  }

  const tokenHash = hashInviteToken(parsed.data.token);
  const now = new Date();

  let claimed: typeof adminInvite.$inferSelect | undefined;
  try {
    [claimed] = await db
      .update(adminInvite)
      .set({
        consumedAt: now,
        consumedIp: ipAddress,
        consumedUserAgent: req.headers.get('user-agent')?.slice(0, 500) || null,
      })
      .where(
        and(
          eq(adminInvite.tokenHash, tokenHash),
          isNull(adminInvite.consumedAt),
          isNull(adminInvite.revokedAt),
          gt(adminInvite.expiresAt, now)
        )
      )
      .returning();
  } catch (error) {
    console.error('[admin-access] invite claim failed', error);
    return NextResponse.json({ error: 'Unable to activate this link' }, { status: 500 });
  }

  if (!claimed) {
    return NextResponse.json(
      { error: 'This access link is invalid, expired, revoked, or has already been used.' },
      { status: 410 }
    );
  }

  const role = claimed.role === 'admin' || claimed.role === 'viewer' ? claimed.role : 'editor';
  const password = generateTemporaryPassword();

  try {
    const [allowlistEntry] = await db
      .insert(lbAdminIpAllowlist)
      .values({
        ipAddress,
        label: `Invite: ${claimed.email}`,
        addedBy: `invite:${claimed.id}`,
        expiresAt: null,
        active: true,
      })
      .onConflictDoUpdate({
        target: lbAdminIpAllowlist.ipAddress,
        set: {
          active: true,
          label: `Invite: ${claimed.email}`,
          expiresAt: null,
        },
      })
      .returning();

    const provisioned = await provisionAdminUser({
      email: claimed.email,
      name: claimed.name,
      role,
      password,
    });

    let delivery: { delivered: boolean; transport: string; error?: string };
    try {
      const result = await sendAdminCredentialsEmail({
        to: claimed.email,
        name: claimed.name,
        password,
        ipAddress,
      });
      delivery = { delivered: result.delivered, transport: result.transport };
    } catch (error) {
      console.error('[admin-access] credentials email failed', error);
      delivery = {
        delivered: false,
        transport: 'smtp',
        error: 'Access was authorized, but the credentials email could not be sent. Ask an admin to issue a new link.',
      };
    }

    await writeAudit({
      actorType: 'system',
      action: 'admin_invite.redeem',
      entityType: 'admin_invite',
      entityId: claimed.id,
      after: {
        email: claimed.email,
        role,
        ipAddress,
        userId: provisioned.id,
        userCreated: provisioned.created,
        allowlistEntryId: allowlistEntry.id,
      },
    });

    return NextResponse.json({
      status: 'authorized',
      email: maskEmail(claimed.email),
      role,
      delivery,
      loginUrl: '/login',
    });
  } catch (error) {
    console.error('[admin-access] provisioning failed', error);
    return NextResponse.json(
      { error: 'Access link was claimed, but account setup failed. Ask an admin to issue a new link.' },
      { status: 500 }
    );
  }
}
