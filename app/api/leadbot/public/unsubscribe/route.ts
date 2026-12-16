export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbPublicTokens, lbDncEntries, lbConsentRecords, lbProspectContacts } from '@/db/schema/leadbot';
import { and, eq } from 'drizzle-orm';
import { writeAudit } from '@/lib/leadbot/audit';

async function loadToken(token: string) {
  const rows = await db
    .select()
    .from(lbPublicTokens)
    .where(and(eq(lbPublicTokens.token, token), eq(lbPublicTokens.kind, 'unsubscribe')))
    .limit(1);
  return rows[0] || null;
}

export async function GET(req: Request) {
  try {
    const token = new URL(req.url).searchParams.get('token');
    if (!token) return NextResponse.json({ error: 'Missing token' }, { status: 400 });

    const record = await loadToken(token);
    if (!record || record.usedAt || (record.expiresAt && record.expiresAt < new Date())) {
      return NextResponse.json({ error: 'Invalid or expired token' }, { status: 404 });
    }

    return NextResponse.json({
      businessName: record.businessName,
      maskedEmail: record.maskedEmail,
      used: Boolean(record.usedAt),
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to load token' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const token: string | undefined = body?.token;
    if (!token) return NextResponse.json({ error: 'Missing token' }, { status: 400 });

    const record = await loadToken(token);
    if (!record) return NextResponse.json({ error: 'Invalid token' }, { status: 404 });

    if (record.usedAt) {
      return NextResponse.json({ ok: true, businessName: record.businessName, alreadyUsed: true });
    }
    if (record.expiresAt && record.expiresAt < new Date()) {
      return NextResponse.json({ error: 'Expired token' }, { status: 410 });
    }

    const emailNorm = record.emailNorm;
    if (emailNorm) {
      await db
        .insert(lbDncEntries)
        .values({
          scopeCountry: record.countryCode ?? undefined,
          matchType: 'email',
          valueNorm: emailNorm,
          reason: 'unsubscribed',
          source: 'unsubscribe_link',
          note: 'One-click unsubscribe',
          addedBy: 'public',
        })
        .onConflictDoNothing();

      await db
        .update(lbConsentRecords)
        .set({ withdrawnAt: new Date(), withdrawalSource: 'unsubscribe_link' })
        .where(eq(lbConsentRecords.emailNorm, emailNorm));

      await db
        .update(lbProspectContacts)
        .set({ status: 'suppressed' })
        .where(eq(lbProspectContacts.valueNorm, emailNorm));
    }

    await db
      .update(lbPublicTokens)
      .set({ usedAt: new Date() })
      .where(eq(lbPublicTokens.id, record.id));

    await writeAudit({
      actorType: 'system',
      action: 'public.unsubscribe',
      entityType: 'public_token',
      entityId: record.id,
      countryCode: record.countryCode,
      after: { emailNorm },
    });

    return NextResponse.json({ ok: true, businessName: record.businessName });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to process unsubscribe' }, { status: 500 });
  }
}
