export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { db } from '@/db';
import {
  lbEnrollments, lbMessages, lbProspects, lbProspectContacts, lbConsentRecords,
  lbSequences, lbSequenceSteps, lbTemplates, lbSenderIdentities, lbPublicTokens, lbGateDecisions,
} from '@/db/schema/leadbot';
import { and, eq } from 'drizzle-orm';
import { requireStaff } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';

export async function POST(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { prospectId, campaignId } = await req.json();
    if (!prospectId || !campaignId) {
      return NextResponse.json({ ok: false, error: 'prospectId and campaignId are required' }, { status: 400 });
    }

    const prospects = await db.select().from(lbProspects).where(eq(lbProspects.id, prospectId)).limit(1);
    const prospect = prospects[0];
    if (!prospect) return NextResponse.json({ ok: false, error: 'Prospect not found' }, { status: 404 });

    const sequences = await db.select().from(lbSequences).where(eq(lbSequences.id, campaignId)).limit(1);
    const sequence = sequences[0];
    if (!sequence) return NextResponse.json({ ok: false, error: 'Campaign not found' }, { status: 404 });

    const contacts = await db
      .select()
      .from(lbProspectContacts)
      .where(and(eq(lbProspectContacts.prospectId, prospectId), eq(lbProspectContacts.kind, 'email'), eq(lbProspectContacts.status, 'active')))
      .limit(1);
    const contact = contacts[0];
    if (!contact) return NextResponse.json({ ok: false, error: 'No active email contact for this prospect' }, { status: 400 });

    const consents = await db
      .select()
      .from(lbConsentRecords)
      .where(and(eq(lbConsentRecords.emailNorm, contact.valueNorm)))
      .limit(1);
    const consent = consents[0];
    if (!consent) return NextResponse.json({ ok: false, error: 'No consent record for this contact' }, { status: 400 });

    const existing = await db
      .select()
      .from(lbEnrollments)
      .where(and(eq(lbEnrollments.sequenceId, campaignId), eq(lbEnrollments.contactId, contact.id)))
      .limit(1);
    if (existing[0]) {
      return NextResponse.json({ ok: true, enrollmentId: existing[0].id, existing: true });
    }

    const steps = await db
      .select()
      .from(lbSequenceSteps)
      .where(eq(lbSequenceSteps.sequenceId, campaignId))
      .orderBy(lbSequenceSteps.stepIndex)
      .limit(1);
    const step = steps[0];
    if (!step) return NextResponse.json({ ok: false, error: 'Campaign has no steps' }, { status: 400 });

    const templates = await db.select().from(lbTemplates).where(eq(lbTemplates.id, step.templateId)).limit(1);
    const template = templates[0];
    if (!template) return NextResponse.json({ ok: false, error: 'Step template not found' }, { status: 400 });

    const senders = await db
      .select()
      .from(lbSenderIdentities)
      .where(eq(lbSenderIdentities.id, sequence.senderIdentityId))
      .limit(1);
    const sender = senders[0];
    if (!sender) return NextResponse.json({ ok: false, error: 'Sender identity not found' }, { status: 400 });

    const [enrollment] = await db
      .insert(lbEnrollments)
      .values({
        sequenceId: campaignId,
        prospectId,
        contactId: contact.id,
        consentRecordId: consent.id,
        status: 'pending_review',
        currentStep: step.stepIndex,
        enrolledBy: guard.user.email || guard.user.id,
      })
      .returning();

    const token = randomUUID();
    await db.insert(lbPublicTokens).values({
      token,
      kind: 'unsubscribe',
      countryCode: prospect.countryCode,
      prospectId,
      contactId: contact.id,
      emailNorm: contact.valueNorm,
      businessName: prospect.name,
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || 'https://mirai.builders';
    const replacements: Record<string, string> = {
      '{{business.name}}': prospect.name,
      '{{business.domain}}': prospect.primaryDomain || '',
      '{{business.region}}': prospect.regionCode || '',
      '{{contact.salutation}}': `${prospect.name} 御中`,
      '{{observation.sentence}}': `${prospect.name}の公開情報を確認しました。`,
      '{{sender.name}}': sender.fromName,
      '{{sender.email}}': sender.fromEmail,
      '{{sender.address}}': sender.postalAddress || '',
      '{{optout_url}}': `${appUrl}/u/${token}`,
    };
    const render = (text: string) =>
      Object.entries(replacements).reduce((acc, [k, v]) => acc.split(k).join(v), text);

    const [message] = await db
      .insert(lbMessages)
      .values({
        enrollmentId: enrollment.id,
        stepId: step.id,
        prospectId,
        contactId: contact.id,
        channel: step.channel,
        toEmailNorm: contact.valueNorm,
        senderIdentityId: sender.id,
        templateId: template.id,
        templateVersion: template.version,
        status: 'pending_review',
        approvalMode: 'human',
        subject: render(template.subject || ''),
        bodyText: render(template.bodyText),
        tokens: replacements,
        personalizationReasons: ['operator enrollment'],
      })
      .returning();

    await db.insert(lbGateDecisions).values({
      stage: 'enroll',
      prospectId,
      contactId: contact.id,
      messageId: message.id,
      allowed: true,
      reasons: [{ name: 'consent_present', passed: true, detail: `Enrolled by ${guard.user.email}` }],
      consentRecordId: consent.id,
    });

    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'prospect.enroll',
      entityType: 'enrollment',
      entityId: enrollment.id,
      countryCode: prospect.countryCode,
      after: { campaignId, messageId: message.id },
    });

    return NextResponse.json({ ok: true, enrollmentId: enrollment.id, messageId: message.id }, { status: 201 });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ ok: false, error: err?.message || 'Enrollment failed' }, { status: 500 });
  }
}
