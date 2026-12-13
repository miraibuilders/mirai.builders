export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbPrivacyRequests } from '@/db/schema/leadbot';
import { eq, desc } from 'drizzle-orm';
import { createHmac } from 'crypto';
import { requireStaff } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';

function hashSubject(email: string, countryCode: string): string {
  const pepper = process.env.DNC_HASH_PEPPER || '';
  return createHmac('sha256', pepper).update(`${email}|${countryCode}`).digest('hex');
}

export async function GET(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const country = searchParams.get('country') || 'JP';

    const requests = await db.select().from(lbPrivacyRequests)
      .where(eq(lbPrivacyRequests.countryCode, country))
      .orderBy(desc(lbPrivacyRequests.receivedAt));

    return NextResponse.json({ requests });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch privacy requests' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { countryCode, kind, organizationName, contactEmail, corporateNumber, details, receivedVia } = body;

    const subjectHash = hashSubject(contactEmail || organizationName || '', countryCode || 'JP');
    const dueAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    const [request] = await db.insert(lbPrivacyRequests).values({
      countryCode: (countryCode || 'JP') as any,
      kind,
      subjectHash,
      subjectHint: organizationName,
      details,
      receivedVia: (receivedVia || 'web') as any,
      dueAt,
    } as any).returning();

    return NextResponse.json(request, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create privacy request' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const { status } = await req.json();

    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const [updated] = await db.update(lbPrivacyRequests)
      .set({ status, handledAt: status !== 'open' ? new Date() : null, handledBy: guard.user.email })
      .where(eq(lbPrivacyRequests.id, id))
      .returning();

    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'privacy.update',
      entityType: 'privacy_request',
      entityId: id,
      after: { status },
    });

    return NextResponse.json(updated);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update privacy request' }, { status: 500 });
  }
}
