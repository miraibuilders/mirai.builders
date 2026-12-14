export const runtime = 'nodejs';
import { createHash, randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbSequences, lbTemplates, lbSenderIdentities, lbSequenceSteps } from '@/db/schema/leadbot';
import { and, desc, eq, sql } from 'drizzle-orm';
import { requireStaff } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';

export async function GET(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const country = searchParams.get('country') || 'JP';

    const campaigns = await db
      .select()
      .from(lbSequences)
      .where(eq(lbSequences.countryCode, country))
      .orderBy(desc(lbSequences.name));

    return NextResponse.json({ campaigns });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch campaigns' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const country = body.countryCode || body.country || 'JP';
    const actor = guard.user.email || guard.user.id;

    let senderId = body.senderIdentityId;
    if (!senderId && body.senderEmail) {
      const senders = await db
        .select()
        .from(lbSenderIdentities)
        .where(and(eq(lbSenderIdentities.countryCode, country), eq(lbSenderIdentities.fromEmail, body.senderEmail)))
        .limit(1);
      senderId = senders[0]?.id;
    }
    if (!senderId) {
      const [created] = await db
        .insert(lbSenderIdentities)
        .values({
          countryCode: country,
          label: body.name || 'Campaign sender',
          fromName: 'MIRAI Lab',
          fromEmail: body.senderEmail || `outreach@${country.toLowerCase()}.mirailab.jp`,
          replyTo: body.senderEmail || null,
          legalName: 'MIRAI Lab',
          postalAddress: 'Tokyo, Japan',
          transport: 'dry_run',
        })
        .returning();
      senderId = created.id;
    }

    const activateNow = Boolean(body.activateNow ?? body.status === 'active');
    const automationEnabled = Boolean(body.automationEnabled ?? body.autoSend);
    const autoSendAck = automationEnabled && activateNow ? `ack-${randomUUID()}` : null;

    const [sequence] = await db.insert(lbSequences).values({
      name: body.name || 'Untitled campaign',
      countryCode: country,
      status: activateNow ? 'active' : 'draft',
      senderIdentityId: senderId,
      targeting: body.filters || body.targeting || {},
      allowedBases: body.allowedBases || ['published_business_address'],
      sendWindow: body.sendWindow || {
        days: [1, 2, 3, 4, 5],
        ranges: [[body.sendWindowStart || '09:30', body.sendWindowEnd || '17:00']],
        tz: 'Asia/Tokyo',
      },
      dailyCap: body.dailyCap || 20,
      tracking: body.tracking || { opens: Boolean(body.trackOpens), clicks: body.trackClicks !== false },
      autoSend: automationEnabled,
      autoSendEnabledBy: autoSendAck ? actor : null,
      autoSendEnabledAt: autoSendAck ? new Date() : null,
      autoSendAck,
      createdBy: actor,
    }).returning();

    const steps: any[] = Array.isArray(body.steps) ? body.steps : [];
    for (const step of steps) {
      let templateId = step.templateId;
      if (!templateId && (step.body || step.bodyText)) {
        const bodyText = step.body || step.bodyText;
        const [template] = await db.insert(lbTemplates).values({
          countryCode: country,
          language: 'ja',
          name: `${sequence.name} step ${step.stepOrder ?? step.stepIndex ?? 0} ${randomUUID().slice(0, 8)}`,
          channel: step.channel || 'email',
          subject: step.subject || '',
          bodyText,
          requiredTokens: ['{{business.name}}', '{{optout_url}}'],
          version: 1,
          status: 'draft',
          contentHash: createHash('sha256').update(`${step.subject || ''}|${bodyText}`).digest('hex'),
        }).returning();
        templateId = template.id;
      }
      if (!templateId) continue;

      await db.insert(lbSequenceSteps).values({
        sequenceId: sequence.id,
        stepIndex: Number(step.stepOrder ?? step.stepIndex ?? 0),
        channel: step.channel || 'email',
        delayBusinessDays: Number(step.delayDays ?? step.delayBusinessDays ?? 0),
        templateId,
      });
    }

    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'campaign.create',
      entityType: 'sequence',
      entityId: sequence.id,
      countryCode: country,
      after: { name: sequence.name, activateNow, automationEnabled, steps: steps.length },
    });

    const storedSteps = await db
      .select()
      .from(lbSequenceSteps)
      .where(eq(lbSequenceSteps.sequenceId, sequence.id))
      .orderBy(sql`${lbSequenceSteps.stepIndex} ASC`);

    return NextResponse.json({ ...sequence, steps: storedSteps }, { status: 201 });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err?.message || 'Failed to create campaign' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const { action } = await req.json();

    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    if (action === 'activate') {
      const [updated] = await db.update(lbSequences)
        .set({ status: 'active' })
        .where(eq(lbSequences.id, id))
        .returning();
      return NextResponse.json(updated);
    }

    if (action === 'pause') {
      const [updated] = await db.update(lbSequences)
        .set({ status: 'paused' })
        .where(eq(lbSequences.id, id))
        .returning();
      return NextResponse.json(updated);
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update campaign' }, { status: 500 });
  }
}
