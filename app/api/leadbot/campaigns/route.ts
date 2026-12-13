export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbSequences, lbTemplates, lbSenderIdentities, lbEnrollments, lbProspects, lbProspectContacts, lbConsentRecords, lbSequenceSteps, lbMessages } from '@/db/schema/leadbot';
import { eq, and, desc } from 'drizzle-orm';
import { requireStaff } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';

export async function GET(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const country = searchParams.get('country') || 'JP';

    const campaigns = await db.select().from(lbSequences).where(eq(lbSequences.countryCode, country)).orderBy(desc(lbSequences.createdBy || ''));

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
    const { name, countryCode, senderIdentityId, targeting, allowedBases, sendWindow, dailyCap, steps, autoSend } = body;

    const [sequence] = await db.insert(lbSequences).values({
      name,
      countryCode: countryCode || 'JP',
      status: 'draft',
      senderIdentityId,
      targeting: targeting || {},
      allowedBases: allowedBases || ['published_business_address'],
      sendWindow: sendWindow || { days: [1,2,3,4,5], ranges: [['09:30','17:00']], tz: 'Asia/Tokyo' },
      dailyCap: dailyCap || 20,
      autoSend: autoSend || false,
      createdBy: guard.user.email,
    }).returning();

    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'campaign.create',
      entityType: 'sequence',
      entityId: sequence.id,
      countryCode: sequence.countryCode,
    });

    // Create steps
    if (steps && Array.isArray(steps)) {
      for (const step of steps) {
        await db.insert(lbSequenceSteps).values({
          sequenceId: sequence.id,
          stepIndex: step.stepIndex || 0,
          channel: step.channel || 'email',
          delayBusinessDays: step.delayBusinessDays || 0,
          templateId: step.templateId,
        });
      }
    }

    return NextResponse.json(sequence, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create campaign' }, { status: 500 });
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
