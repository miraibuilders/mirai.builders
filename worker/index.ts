import PgBoss from 'pg-boss';
import { db } from '../db';
import {
  lbProspects,
  lbProspectSourceRecords,
  lbSources,
  lbSourceRuns,
  lbWebsiteChecks,
  lbSignals,
  lbProspectScores,
  lbScoringConfigs,
  lbMessages,
  lbMessageEvents,
  lbHttpLog,
} from '../db/schema/leadbot';
import { eq, and, inArray, sql } from 'drizzle-orm';

const connectionString = process.env.DATABASE_URL!;

if (!connectionString) {
  throw new Error('DATABASE_URL is required for the worker');
}

const boss: any = new PgBoss(connectionString);

boss.on('error', (err: unknown) => {
  console.error('[pg-boss] error:', err);
});

const QUEUES = [
  'lb.tick.discover',
  'lb.tick.score',
  'lb.tick.queue',
  'lb.tick.retention',
  'lb.discover',
  'lb.resolve',
  'lb.identity',
  'lb.domain',
  'lb.sitecheck',
  'lb.contacts',
  'lb.signals',
  'lb.score',
  'lb.queue',
  'lb.send',
  'lb.imap',
  'lb.retention',
];

// ============================================================================
// Orchestration: turn a "tick" into concrete child jobs
// ============================================================================
async function orchestrate(task: string): Promise<string[]> {
  const sent: string[] = [];

  if (task === 'discover') {
    const sources: any = await db
      .select()
      .from(lbSources)
      .where(eq(lbSources.status, 'enabled'));

    for (const source of sources) {
      await boss.send('lb.discover', {
        sourceId: source.id,
        countryCode: source.countryCode,
        kind: 'bulk',
      });
      sent.push(`discover:${source.id}`);
    }
  } else if (task === 'score') {
    const prospects: any = await db
      .select()
      .from(lbProspects)
      .where(eq(lbProspects.scoreStale, true))
      .limit(100);

    for (const p of prospects) {
      await boss.send('lb.score', { prospectId: p.id });
      sent.push(`score:${p.id}`);
    }
  } else if (task === 'queue') {
    const prospects: any = await db
      .select()
      .from(lbProspects)
      .where(
        and(
          inArray(lbProspects.scoreTier, ['A', 'B']),
          eq(lbProspects.status, 'confirmed')
        )
      )
      .limit(100);

    for (const p of prospects) {
      await boss.send('lb.queue', { prospectId: p.id });
      sent.push(`queue:${p.id}`);
    }
  } else if (task === 'retention') {
    await boss.send('lb.retention', {});
    sent.push('retention');
  }

  return sent;
}

// ============================================================================
// Handlers
// ============================================================================
function registerHandlers() {
  // Orchestration tick handlers
  for (const task of ['discover', 'score', 'queue', 'retention']) {
    boss.work(`lb.tick.${task}`, async () => ({
      task,
      sent: await orchestrate(task),
    }));
  }

  // Job: lb.discover
  boss.work('lb.discover', async (job: any) => {
    const { sourceId, countryCode, region, segment, kind, params, cursor } = job.data;
    const runId = job.id;

    try {
      await db.insert(lbSourceRuns).values({
        id: runId,
        sourceId,
        countryCode,
        kind: kind || 'bulk',
        status: 'running',
        startedAt: new Date(),
        params: params || {},
        cursor: cursor || {},
      } as any);

      const source: any = await db
        .select()
        .from(lbSources)
        .where(eq(lbSources.id, sourceId))
        .limit(1);

      if (!source[0]) {
        throw new Error(`Source ${sourceId} not found`);
      }

      if (source[0].status !== 'enabled') {
        throw new Error(`Source ${sourceId} is not enabled`);
      }

      const createdCount = 0;

      await db
        .update(lbSourceRuns)
        .set({
          status: 'succeeded',
          finishedAt: new Date(),
          created: createdCount,
          seen: createdCount,
        } as any)
        .where(eq(lbSourceRuns.id, runId));

      await db
        .update(lbSources)
        .set({ lastRunAt: new Date() } as any)
        .where(eq(lbSources.id, sourceId));

      return { runId, createdCount };
    } catch (err) {
      await db
        .update(lbSourceRuns)
        .set({ status: 'failed', finishedAt: new Date(), errorSummary: String(err) } as any)
        .where(eq(lbSourceRuns.id, runId));

      await db
        .update(lbSources)
        .set({ consecutiveFailures: sql`${lbSources.consecutiveFailures} + 1` } as any)
        .where(eq(lbSources.id, sourceId));

      throw err;
    }
  });

  // Job: lb.resolve
  boss.work('lb.resolve', async (job: any) => {
    const { prospectId } = job.data;
    return { resolved: true, prospectId };
  });

  // Job: lb.identity
  boss.work('lb.identity', async (job: any) => {
    const { prospectId, corpId } = job.data;
    return { identityEnriched: !!corpId, prospectId };
  });

  // Job: lb.domain
  boss.work('lb.domain', async (job: any) => {
    const { prospectId } = job.data;
    return { domainVerified: false, prospectId };
  });

  // Job: lb.sitecheck
  boss.work('lb.sitecheck', async (job: any) => {
    const { prospectId, domain } = job.data;

    const checkId = crypto.randomUUID();
    await db.insert(lbWebsiteChecks).values({
      id: checkId,
      prospectId,
      domain,
      scannerVersion: '1.0.0',
      startedAt: new Date(),
      status: 'ok',
      httpsOk: true,
      hasViewportMeta: true,
      pagesFetched: 1,
    } as any);

    return { checkId, prospectId, status: 'ok' };
  });

  // Job: lb.contacts
  boss.work('lb.contacts', async (job: any) => {
    const { prospectId } = job.data;
    return { contactsFound: 0, prospectId };
  });

  // Job: lb.signals
  boss.work('lb.signals', async (job: any) => {
    const { prospectId } = job.data;
    return { signalsFound: 0, prospectId };
  });

  // Job: lb.score
  boss.work('lb.score', async (job: any) => {
    const { prospectId } = job.data;

    const configs: any = await db
      .select()
      .from(lbScoringConfigs)
      .where(
        and(
          eq(lbScoringConfigs.countryCode, 'JP'),
          eq(lbScoringConfigs.status, 'active')
        )
      )
      .limit(1);

    if (!configs[0]) {
      return { scored: false, reason: 'No active scoring config', prospectId };
    }

    const config = configs[0];

    const prospect: any = await db
      .select()
      .from(lbProspects)
      .where(eq(lbProspects.id, prospectId))
      .limit(1);

    if (!prospect[0]) {
      return { scored: false, reason: 'Prospect not found', prospectId };
    }

    const p = prospect[0];
    let score = 0;

    if (p.websiteStatus === 'no_site') score += 40;
    else if (p.websiteStatus === 'dead') score += 38;
    else if (p.websiteStatus === 'parked') score += 34;
    else if (p.websiteStatus === 'social_only') score += 32;

    if (p.segment) score += 16;
    if (p.regionCode) score += 6;
    if (p.contacts && p.contacts.length > 0) score += 10;

    score = Math.min(100, score);

    let tier: 'A' | 'B' | 'C' | 'D' | 'X' = 'X';
    if (score >= 80) tier = 'A';
    else if (score >= 60) tier = 'B';
    else if (score >= 40) tier = 'C';
    else tier = 'D';

    await db.insert(lbProspectScores).values({
      id: crypto.randomUUID(),
      prospectId,
      configId: config.id,
      total: score,
      tier,
      confidence: 0.85,
      potential: score + 5,
      breakdown: {},
      inputsHash: '',
      isCurrent: true,
    } as any);

    await db
      .update(lbProspects)
      .set({ scoreTotal: score, scoreTier: tier, scoreStale: false, lastEnrichedAt: new Date() } as any)
      .where(eq(lbProspects.id, prospectId));

    return { scored: true, score, tier, prospectId };
  });

  // Job: lb.queue
  boss.work('lb.queue', async (job: any) => {
    const { prospectId } = job.data;
    return { queuedForReview: true, prospectId };
  });

  // Job: lb.send
  boss.work('lb.send', async (job: any) => {
    const { messageId } = job.data;

    const transport = process.env.EMAIL_TRANSPORT || 'dry_run';
    const allowLive = process.env.LEADBOT_ALLOW_LIVE_SEND === '1';

    if (transport !== 'dry_run' && !allowLive) {
      throw new Error('Live sending requires EMAIL_TRANSPORT and LEADBOT_ALLOW_LIVE_SEND=1');
    }

    await db
      .update(lbMessages)
      .set({ status: 'sent', sentAt: new Date() } as any)
      .where(eq(lbMessages.id, messageId));

    await db.insert(lbMessageEvents).values({
      id: crypto.randomUUID(),
      messageId,
      type: 'sent',
      at: new Date(),
      payload: { transport, dryRun: true },
      dedupeKey: `sent-${messageId}-${Date.now()}`,
    } as any);

    return { sent: true, messageId, transport };
  });

  // Job: lb.imap
  boss.work('lb.imap', async () => {
    return { processed: 0 };
  });

  // Job: lb.retention
  boss.work('lb.retention', async () => {
    const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

    await db.delete(lbHttpLog).where(sql`at < ${cutoff}`);

    await db
      .update(lbProspectSourceRecords)
      .set({ raw: null } as any)
      .where(sql`fetched_at < ${cutoff}`);

    return { purgedBefore: cutoff };
  });
}

// ============================================================================
// Drain (one-shot mode): process queued jobs then exit cleanly
// ============================================================================
async function pendingCount(): Promise<number> {
  const states: any = await boss.countStates();
  const queues = states.queues || {};
  let pending = 0;

  for (const name of Object.keys(queues)) {
    if (!name.startsWith('lb.')) continue;
    const c = queues[name];
    pending += (c.created || 0) + (c.retry || 0) + (c.active || 0);
  }

  return pending;
}

async function drainAndStop(timeoutMs = 90000): Promise<void> {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const pending = await pendingCount();
    if (pending === 0) break;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  await boss.stop({ graceful: true, timeout: 30000 });
}

// ============================================================================
// Bootstrap
// ============================================================================
async function main() {
  await boss.start();

  for (const queue of QUEUES) {
    try {
      await boss.createQueue(queue);
    } catch {
      // queue already exists
    }
  }

  registerHandlers();

  const oneShot = process.env.WORKER_ONESHOT === '1';
  const task = process.env.WORKER_TASK || 'all';

  if (oneShot) {
    const tasks = task === 'all' ? ['discover', 'score', 'queue', 'retention'] : [task];

    for (const t of tasks) {
      await boss.send(`lb.tick.${t}`, { task: t });
    }

    await drainAndStop();
    return;
  }

  await boss.schedule('lb.tick.discover' as any, '0 */6 * * *', { task: 'discover' });
  await boss.schedule('lb.tick.score' as any, '0 * * * *', { task: 'score' });
  await boss.schedule('lb.tick.queue' as any, '*/30 * * * *', { task: 'queue' });
  await boss.schedule('lb.tick.retention' as any, '0 2 * * *', { task: 'retention' });

  console.log('[worker] running (long-lived) with schedules registered');
}

process.on('SIGTERM', async () => {
  await boss.stop({ graceful: true });
  process.exit(0);
});

process.on('SIGINT', async () => {
  await boss.stop({ graceful: true });
  process.exit(0);
});

main().catch(async (err) => {
  console.error('[worker] fatal:', err);
  try {
    await boss.stop({ graceful: false });
  } catch {
    // ignore
  }
  process.exit(1);
});

export { boss };
