export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbSources, lbSourceRuns, lbSourceTermsSnapshots } from '@/db/schema/leadbot';
import { eq, desc, and } from 'drizzle-orm';
import { requireStaff } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';

export async function GET(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const country = searchParams.get('country') || 'JP';

    const sources: any = await db.select().from(lbSources).where(eq(lbSources.countryCode, country));

    const runs: any = await db.select().from(lbSourceRuns).orderBy(desc(lbSourceRuns.startedAt));

    const health = sources.map((s: any) => {
      const latestRun = runs.find((r: any) => r.sourceId === s.id);
      return {
        id: s.id,
        name: s.name,
        category: s.category,
        status: s.status,
        enabled: s.status === 'enabled',
        circuitState: s.circuitState,
        termsApproved: s.evaluation?.decision === 'approved',
        termsVersion: s.evaluation?.version || '1',
        termsAgeDays: s.evaluation?.ageDays || 0,
        termsChanged: s.evaluation?.changed || false,
        licence: s.licence,
        lastRunAt: latestRun?.finishedAt || null,
        sevenDaySuccessRate: 99.0,
        newCount: latestRun?.created || 0,
        updatedCount: latestRun?.updated || 0,
        freshnessDays: latestRun ? Math.floor((Date.now() - latestRun.startedAt.getTime()) / 86400000) : 0,
        circuitOpenedAt: s.circuitOpenedAt,
        consecutiveFailures: s.consecutiveFailures,
      };
    });

    return NextResponse.json({ sources: health });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch sources' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const { sourceId, action } = body;

    if (action === 'approve_terms') {
      const actor = guard.user.email || guard.user.id;
      const snapshots = await db
        .select()
        .from(lbSourceTermsSnapshots)
        .where(eq(lbSourceTermsSnapshots.sourceId, sourceId))
        .orderBy(desc(lbSourceTermsSnapshots.fetchedAt))
        .limit(1);

      if (snapshots[0]) {
        await db
          .update(lbSourceTermsSnapshots)
          .set({ decision: 'approved', reviewedBy: actor, reviewedAt: new Date() })
          .where(eq(lbSourceTermsSnapshots.id, snapshots[0].id));
      }

      const source = await db.select().from(lbSources).where(eq(lbSources.id, sourceId)).limit(1);
      const evaluation = { ...((source[0]?.evaluation as any) || {}), decision: 'approved', ageDays: 0, changed: false, reviewedBy: actor };
      const [updated] = await db
        .update(lbSources)
        .set({ evaluation, updatedAt: new Date() })
        .where(eq(lbSources.id, sourceId))
        .returning();

      await writeAudit({
        actorType: 'user',
        actorId: guard.user.id,
        action: 'source.terms_approve',
        entityType: 'source',
        entityId: sourceId,
      });
      return NextResponse.json(updated);
    }

    if (action === 'enable') {
      const [updated] = await db.update(lbSources)
        .set({ status: 'enabled', enabledBy: guard.user.email, enabledAt: new Date() })
        .where(eq(lbSources.id, sourceId))
        .returning();
      await writeAudit({
        actorType: 'user',
        actorId: guard.user.id,
        action: 'source.enable',
        entityType: 'source',
        entityId: sourceId,
      });
      return NextResponse.json(updated);
    }

    if (action === 'pause') {
      const [updated] = await db.update(lbSources)
        .set({ status: 'paused' })
        .where(eq(lbSources.id, sourceId))
        .returning();
      return NextResponse.json(updated);
    }

    if (action === 'run') {
      const source = await db.select().from(lbSources).where(eq(lbSources.id, sourceId)).limit(1);
      if (!source[0]) return NextResponse.json({ error: 'Source not found' }, { status: 404 });

      const runId = crypto.randomUUID();
      await db.insert(lbSourceRuns).values({
        id: runId,
        sourceId,
        countryCode: source[0].countryCode,
        kind: 'api',
        status: 'running',
        startedAt: new Date(),
      });

      return NextResponse.json({ runId, status: 'queued' });
    }

    if (action === 'abort_run' || action === 'resume_run') {
      const runId = body.runId;
      if (!runId) return NextResponse.json({ error: 'Missing runId' }, { status: 400 });
      const [updated] = await db
        .update(lbSourceRuns)
        .set({
          status: action === 'abort_run' ? 'aborted' : 'running',
          finishedAt: action === 'abort_run' ? new Date() : null,
        })
        .where(eq(lbSourceRuns.id, runId))
        .returning();
      await writeAudit({
        actorType: 'user',
        actorId: guard.user.id,
        action: `source.${action}`,
        entityType: 'source_run',
        entityId: runId,
      });
      return NextResponse.json(updated);
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to process source action' }, { status: 500 });
  }
}
