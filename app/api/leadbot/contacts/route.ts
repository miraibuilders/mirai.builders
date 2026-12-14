export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbProspectContacts, lbConsentRecords, lbProspects } from '@/db/schema/leadbot';
import { eq } from 'drizzle-orm';
import { requireStaff } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';
import { isPersonalNameLikeLocalPart } from '@/lib/leadbot/scoring';

export async function GET(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const prospectId = searchParams.get('prospectId');
    if (!prospectId) return NextResponse.json({ error: 'Missing prospectId' }, { status: 400 });

    const contacts = await db
      .select()
      .from(lbProspectContacts)
      .where(eq(lbProspectContacts.prospectId, prospectId));
    return NextResponse.json({ contacts });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch contacts' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const { prospectId, email, roleTitle, evidenceUrl, evidenceExcerpt } = body;
    const emailNorm = String(email || '').trim().toLowerCase();

    if (!prospectId || !emailNorm.includes('@')) {
      return NextResponse.json({ ok: false, error: 'Valid prospect and email are required' }, { status: 400 });
    }
    if (isPersonalNameLikeLocalPart(emailNorm)) {
      return NextResponse.json(
        { ok: false, error: 'Personal-name-like addresses are not allowed; use a role-based address' },
        { status: 400 }
      );
    }

    const prospects = await db.select().from(lbProspects).where(eq(lbProspects.id, prospectId)).limit(1);
    if (!prospects[0]) return NextResponse.json({ ok: false, error: 'Prospect not found' }, { status: 404 });

    const roleBased = !isPersonalNameLikeLocalPart(emailNorm);
    const [contact] = await db
      .insert(lbProspectContacts)
      .values({
        prospectId,
        kind: 'email',
        value: emailNorm,
        valueNorm: emailNorm,
        roleBased,
        personalNameLike: !roleBased,
        foundVia: 'operator',
        foundOnUrl: evidenceUrl || null,
        publishedForBusiness: Boolean(evidenceUrl),
        noSolicitationNotice: false,
        evidence: { excerpt: evidenceExcerpt || '', roleTitle: roleTitle || '' },
        verification: 'syntax_ok',
        status: 'active',
        firstSeenAt: new Date(),
        lastSeenAt: new Date(),
      } as any)
      .returning();

    await db.insert(lbConsentRecords).values({
      countryCode: prospects[0].countryCode,
      contactId: contact.id,
      emailNorm,
      basis: evidenceUrl ? 'published_business_address' : 'legitimate_interest_b2b',
      evidenceType: evidenceUrl ? 'website_published_role_inbox' : 'operator_attestation',
      evidence: { url: evidenceUrl || null, excerpt: evidenceExcerpt || '', roleTitle: roleTitle || '', addedBy: guard.user.email },
      obtainedAt: new Date(),
      obtainedBy: guard.user.email || guard.user.id,
      policyVersion: 1,
    } as any);

    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'contact.add',
      entityType: 'contact',
      entityId: contact.id,
      countryCode: prospects[0].countryCode,
      after: { emailNorm, evidenceUrl: evidenceUrl || null },
    });

    return NextResponse.json({ ok: true, contact }, { status: 201 });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ ok: false, error: err?.message || 'Failed to add contact' }, { status: 500 });
  }
}
