export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbProspects, lbReviewDecisions, lbAuditLog } from '@/db/schema/leadbot';
import { eq, and, sql } from 'drizzle-orm';
import { requireStaff } from '@/lib/leadbot/guard';

export async function POST(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { sourceId, targetId } = await req.json();
    if (!sourceId || !targetId) {
      return NextResponse.json({ error: 'sourceId and targetId are required' }, { status: 400 });
    }
    if (sourceId === targetId) {
      return NextResponse.json({ error: 'Cannot merge a prospect into itself' }, { status: 400 });
    }

    const rows = await db
      .select()
      .from(lbProspects)
      .where(sql`${lbProspects.id} IN (${sourceId}, ${targetId})`);
    const source = rows.find((r) => r.id === sourceId);
    const target = rows.find((r) => r.id === targetId);
    if (!source || !target) {
      return NextResponse.json({ error: 'Prospect not found' }, { status: 404 });
    }

    await db.execute(sql`update lb_prospect_source_records set prospect_id = ${targetId} where prospect_id = ${sourceId}`);
    await db.execute(sql`update lb_prospect_contacts set prospect_id = ${targetId} where prospect_id = ${sourceId}`);
    await db.execute(sql`update lb_consent_records set contact_id = null where contact_id in (select id from lb_prospect_contacts where prospect_id = ${sourceId})`);
    await db.execute(sql`update lb_gate_decisions set prospect_id = ${targetId} where prospect_id = ${sourceId}`);
    await db.execute(sql`update lb_review_decisions set prospect_id = ${targetId} where prospect_id = ${sourceId}`);
    await db.execute(sql`update lb_website_checks set prospect_id = ${targetId} where prospect_id = ${sourceId}`);
    await db.execute(sql`update lb_prospect_field_provenance set prospect_id = ${targetId} where prospect_id = ${sourceId}`);
    await db.execute(sql`update lb_enrollments set prospect_id = ${targetId} where prospect_id = ${sourceId}`);
    await db.execute(sql`update lb_messages set prospect_id = ${targetId} where prospect_id = ${sourceId}`);

    await db
      .update(lbProspects)
      .set({ status: 'merged', scoreStale: true, lastSeenAt: new Date() })
      .where(eq(lbProspects.id, sourceId));
    await db
      .update(lbProspects)
      .set({ scoreStale: true, lastSeenAt: new Date() })
      .where(eq(lbProspects.id, targetId));

    await db.insert(lbReviewDecisions).values({
      prospectId: targetId,
      decision: 'not_duplicate',
      note: `Merged ${source.name || sourceId} into ${target.name || targetId}`,
      decidedBy: guard.user.email || guard.user.id,
    });

    await db.insert(lbAuditLog).values({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'prospect.merge',
      entityType: 'prospect',
      entityId: targetId,
      countryCode: target.countryCode,
      after: { sourceId, targetId },
    });

    return NextResponse.json({ ok: true, sourceId, targetId });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err?.message || 'Failed to merge prospects' }, { status: 500 });
  }
}
