export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbProspects, lbReviewDecisions, lbProspectScores } from '@/db/schema/leadbot';
import { eq, desc, and } from 'drizzle-orm';
import { requireStaff } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';

export async function GET(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const country = searchParams.get('country') || 'JP';
    const lane = searchParams.get('lane');
    const tier = searchParams.get('tier');

    const conditions: any[] = [eq(lbProspects.countryCode, country)];
    if (lane === 'verify') conditions.push(eq(lbProspects.status, 'needs_review'));
    if (tier) conditions.push(eq(lbProspects.scoreTier, tier as any));

    const prospects = await db.select().from(lbProspects)
      .where(and(...conditions))
      .orderBy(desc(lbProspects.scoreTotal))
      .limit(50);

    return NextResponse.json({ prospects });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch review queue' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const { prospectId, decision, reasonCode, note, snoozeUntil, scoreId } = body;

    const [reviewDecision] = await db.insert(lbReviewDecisions).values({
      prospectId,
      decision,
      reasonCode,
      note,
      snoozeUntil: snoozeUntil ? new Date(snoozeUntil) : null,
      decidedBy: guard.user.email,
      scoreId,
    } as any).returning();

    let updateData: any = {};
    if (decision === 'confirm') {
      updateData.status = 'confirmed';
    } else if (decision === 'reject') {
      updateData.status = 'rejected';
    } else if (decision === 'snooze') {
      updateData.status = 'snoozed';
      updateData.snoozeUntil = snoozeUntil ? new Date(snoozeUntil) : null;
    }

    await db.update(lbProspects).set(updateData).where(eq(lbProspects.id, prospectId));

    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: `review.${decision}`,
      entityType: 'prospect',
      entityId: prospectId,
      after: { decision, reasonCode },
    });

    return NextResponse.json({ reviewDecision, success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to process review decision' }, { status: 500 });
  }
}
