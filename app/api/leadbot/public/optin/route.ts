export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbPublicTokens, lbConsentRecords, lbDncEntries } from '@/db/schema/leadbot';
import { and, eq } from 'drizzle-orm';
import { writeAudit } from '@/lib/leadbot/audit';

export async function GET(req: Request) {
  try {
    const token = new URL(req.url).searchParams.get('token');
    if (!token) return NextResponse.json({ error: 'Missing token' }, { status: 400 });

    const rows = await db
      .select()
      .from(lbPublicTokens)
      .where(and(eq(lbPublicTokens.token, token), eq(lbPublicTokens.kind, 'optin')))
      .limit(1);
    const record = rows[0];
    if (!record || (record.expiresAt && record.expiresAt < new Date())) {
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

    const rows = await db
      .select()
      .from(lbPublicTokens)
      .where(and(eq(lbPublicTokens.token, token), eq(lbPublicTokens.kind, 'optin')))
      .limit(1);
    const record = rows[0];
    if (!record) return NextResponse.json({ error: 'Invalid token' }, { status: 404 });

    if (record.usedAt) {
      return NextResponse.json({ ok: true, businessName: record.businessName, alreadyUsed: true });
    }
    if (record.expiresAt && record.expiresAt < new Date()) {
      return NextResponse.json({ error: 'Expired token' }, { status: 410 });
    }

    const emailNorm = record.emailNorm;
    if (emailNorm) {
      await db.insert(lbConsentRecords).values({
        countryCode: (record.countryCode || 'JP') as any,
        contactId: record.contactId ?? undefined,
        emailNorm,
        basis: 'opt_in_explicit',
        purpose: 'b2b_it_services_outreach',
        evidenceType: 'double_opt_in',
        evidence: { token, confirmedAt: new Date().toISOString() },
        obtainedAt: new Date(),
        obtainedBy: 'public',
        policyVersion: 1,
      });

      await db
        .delete(lbDncEntries)
        .where(and(eq(lbDncEntries.matchType, 'email'), eq(lbDncEntries.valueNorm, emailNorm)));
    }

    await db
      .update(lbPublicTokens)
      .set({ usedAt: new Date() })
      .where(eq(lbPublicTokens.id, record.id));

    await writeAudit({
      actorType: 'system',
      action: 'public.optin',
      entityType: 'public_token',
      entityId: record.id,
      countryCode: record.countryCode,
      after: { emailNorm },
    });

    return NextResponse.json({ ok: true, businessName: record.businessName });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to process opt-in' }, { status: 500 });
  }
}
