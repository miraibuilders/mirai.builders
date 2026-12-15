export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { and, desc, eq, gt, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db';
import { adminInvite } from '@/db/schema/auth';
import { requireAdmin } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';
import {
  buildInviteUrl,
  generateInviteToken,
  hashInviteToken,
  newInviteId,
  sendInviteLinkEmail,
  type InviteRole,
} from '@/lib/admin/invites';

const inviteSchema = z.object({
  email: z.string().trim().email().max(254),
  name: z.string().trim().max(120).optional().nullable(),
  role: z.enum(['admin', 'editor', 'viewer']).default('editor'),
  note: z.string().trim().max(500).optional().nullable(),
  expiresInHours: z.coerce.number().int().min(1).max(168).default(24),
  sendEmail: z.boolean().default(false),
});

function inviteStatus(row: {
  revokedAt: Date | null;
  consumedAt: Date | null;
  expiresAt: Date;
}) {
  if (row.revokedAt) return 'revoked';
  if (row.consumedAt) return 'used';
  if (row.expiresAt.getTime() <= Date.now()) return 'expired';
  return 'active';
}

export async function GET(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return guard.response;

  try {
    const rows = await db
      .select({
        id: adminInvite.id,
        email: adminInvite.email,
        name: adminInvite.name,
        role: adminInvite.role,
        note: adminInvite.note,
        createdAt: adminInvite.createdAt,
        expiresAt: adminInvite.expiresAt,
        consumedAt: adminInvite.consumedAt,
        consumedIp: adminInvite.consumedIp,
        revokedAt: adminInvite.revokedAt,
      })
      .from(adminInvite)
      .orderBy(desc(adminInvite.createdAt))
      .limit(100);

    return NextResponse.json({
      invites: rows.map((row) => ({
        ...row,
        status: inviteStatus(row),
      })),
    });
  } catch (error) {
    console.error('[admin-invites] list failed', error);
    return NextResponse.json({ error: 'Failed to load invites' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = inviteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid invite details', issues: parsed.error.issues }, { status: 400 });
  }

  const { email, name, role, note, expiresInHours, sendEmail } = parsed.data;
  const token = generateInviteToken();
  const tokenHash = hashInviteToken(token);
  const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);
  const link = buildInviteUrl(token);

  try {
    const [created] = await db
      .insert(adminInvite)
      .values({
        id: newInviteId(),
        tokenHash,
        email: email.toLowerCase(),
        name: name || null,
        role: role satisfies InviteRole,
        note: note || null,
        createdBy: guard.user.email,
        expiresAt,
      })
      .returning();

    let delivery: { delivered: boolean; transport: string; error?: string } | null = null;
    if (sendEmail) {
      try {
        const result = await sendInviteLinkEmail({
          to: email,
          name,
          link,
          expiresAt,
          role,
        });
        delivery = { delivered: result.delivered, transport: result.transport };
      } catch (error) {
        console.error('[admin-invites] invite email failed', error);
        delivery = {
          delivered: false,
          transport: 'smtp',
          error: 'Invite created, but the email could not be sent.',
        };
      }
    }

    const qrDataUrl = await QRCode.toDataURL(link, {
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 512,
      color: { dark: '#030916', light: '#F5F8FD' },
    });

    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'admin_invite.create',
      entityType: 'admin_invite',
      entityId: created.id,
      after: { email: created.email, role: created.role, expiresAt: created.expiresAt },
    });

    return NextResponse.json(
      {
        invite: {
          id: created.id,
          email: created.email,
          name: created.name,
          role: created.role,
          note: created.note,
          status: 'active',
          createdAt: created.createdAt,
          expiresAt: created.expiresAt,
        },
        link,
        qrDataUrl,
        delivery,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[admin-invites] create failed', error);
    return NextResponse.json({ error: 'Failed to create invite' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  try {
    const [updated] = await db
      .update(adminInvite)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(adminInvite.id, id),
          isNull(adminInvite.revokedAt),
          isNull(adminInvite.consumedAt),
          gt(adminInvite.expiresAt, new Date())
        )
      )
      .returning();

    if (!updated) {
      return NextResponse.json({ error: 'Invite is no longer active' }, { status: 404 });
    }

    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'admin_invite.revoke',
      entityType: 'admin_invite',
      entityId: updated.id,
      before: { email: updated.email, role: updated.role },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[admin-invites] revoke failed', error);
    return NextResponse.json({ error: 'Failed to revoke invite' }, { status: 500 });
  }
}
