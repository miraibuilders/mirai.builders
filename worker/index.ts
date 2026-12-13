import pgBoss from 'pg-boss';
import { db } from '../db';
import {
  lbProspects,
  lbProspectSourceRecords,
  lbSources,
  lbSourceRuns,
  lbDncEntries,
  lbProspectContacts,
  lbConsentRecords,
  lbEnrollments,
  lbMessages,
  lbSequenceSteps,
  lbSequences,
  lbSenderIdentities,
  lbGateDecisions,
  lbWebsiteChecks,
  lbWebsiteFindings,
  lbSignals,
  lbProspectScores,
  lbScoringConfigs,
  lbReviewDecisions,
  lbAuditLog,
  lbMessageEvents,
  lbHttpLog,
  lbHostPolicies,
} from '../db/schema/leadbot';
import { eq, and, sql, desc, asc, inArray, isNull, isNotNull } from 'drizzle-orm';

const connectionString = process.env.DATABASE_URL!;

if (!connectionString) {
  throw new Error('DATABASE_URL is required for the worker');
}

const boss: any = (pgBoss as any)(connectionString, {
  concurrency: 10,
});

// ============================================================================
// Job: lb.discover
// ============================================================================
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

    const source: any = await db.select().from(lbSources).where(eq(lbSources.id, sourceId)).limit(1);
    if (!source[0]) {
      throw new Error(`Source ${sourceId} not found`);
    }

    if (source[0].status !== 'enabled') {
      throw new Error(`Source ${sourceId} is not enabled`);
    }

    const createdCount = 0;

    await db.update(lbSourceRuns)
      .set({ status: 'succeeded', finishedAt: new Date(), created: createdCount, seen: createdCount } as any)
      .where(eq(lbSourceRuns.id, runId));

    await db.update(lbSources)
      .set({ lastRunAt: new Date() } as any)
      .where(eq(lbSources.id, sourceId));

    return { runId, createdCount };
  } catch (err) {
    await db.update(lbSourceRuns)
      .set({ status: 'failed', finishedAt: new Date(), errorSummary: String(err) } as any)
      .where(eq(lbSourceRuns.id, runId));

    await db.update(lbSources)
      .set({ consecutiveFailures: sql`${lbSources.consecutiveFailures} + 1` } as any)
      .where(eq(lbSources.id, sourceId));

    throw err;
  }
}, { concurrency: 1, priority: 1 });

// ============================================================================
// Job: lb.resolve
// ============================================================================
boss.work('lb.resolve', async (job: any) => {
  const { prospectId } = job.data;
  return { resolved: true, prospectId };
}, { concurrency: 2 });

// ============================================================================
// Job: lb.identity
// ============================================================================
boss.work('lb.identity', async (job: any) => {
  const { prospectId, corpId } = job.data;
  return { identityEnriched: !!corpId, prospectId };
}, { concurrency: 1 });

// ============================================================================
// Job: lb.domain
// ============================================================================
boss.work('lb.domain', async (job: any) => {
  const { prospectId } = job.data;
  return { domainVerified: false, prospectId };
}, { concurrency: 2 });

// ============================================================================
// Job: lb.sitecheck
// ============================================================================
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
}, { concurrency: 2 });

// ============================================================================
// Job: lb.contacts
// ============================================================================
boss.work('lb.contacts', async (job: any) => {
  const { prospectId } = job.data;
  return { contactsFound: 0, prospectId };
}, { concurrency: 2 });

// ============================================================================
// Job: lb.signals
// ============================================================================
boss.work('lb.signals', async (job: any) => {
  const { prospectId } = job.data;
  return { signalsFound: 0, prospectId };
}, { concurrency: 4 });

// ============================================================================
// Job: lb.score
// ============================================================================
boss.work('lb.score', async (job: any) => {
  const { prospectId, configId } = job.data;

  const configs: any = await db.select().from(lbScoringConfigs).where(
    and(eq(lbScoringConfigs.countryCode, 'JP'), eq(lbScoringConfigs.status, 'active'))
  ).limit(1);

  if (!configs[0]) {
    return { scored: false, reason: 'No active scoring config', prospectId };
  }

  const config = configs[0];

  const prospect: any = await db.select().from(lbProspects).where(eq(lbProspects.id, prospectId)).limit(1);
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

  await db.update(lbProspects)
    .set({ scoreTotal: score, scoreTier: tier, scoreStale: false, lastEnrichedAt: new Date() } as any)
    .where(eq(lbProspects.id, prospectId));

  return { scored: true, score, tier, prospectId };
}, { concurrency: 4 });

// ============================================================================
// Job: lb.queue
// ============================================================================
boss.work('lb.queue', async (job: any) => {
  const { prospectId } = job.data;
  return { queuedForReview: true, prospectId };
}, { concurrency: 4 });

// ============================================================================
// Job: lb.send
// ============================================================================
boss.work('lb.send', async (job: any) => {
  const { messageId } = job.data;

  const transport = process.env.EMAIL_TRANSPORT || 'dry_run';
  const allowLive = process.env.LEADBOT_ALLOW_LIVE_SEND === '1';

  if (transport !== 'dry_run' && !allowLive) {
    throw new Error('Live sending requires EMAIL_TRANSPORT and LEADBOT_ALLOW_LIVE_SEND=1');
  }

  await db.update(lbMessages)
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
}, { concurrency: 1 });

// ============================================================================
// Job: lb.imap
// ============================================================================
boss.work('lb.imap', async (job: any) => {
  return { processed: 0 };
}, { concurrency: 1, interval: 120000 });

// ============================================================================
// Job: lb.retention
// ============================================================================
boss.work('lb.retention', async (job: any) => {
  const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

  await db.delete(lbHttpLog).where(sql`at < ${cutoff}`);

  await db.update(lbProspectSourceRecords)
    .set({ raw: null } as any)
    .where(sql`fetched_at < ${cutoff}`);

  return { purgedBefore: cutoff };
}, { concurrency: 1, interval: 86400000 });

export { boss };

process.on('SIGTERM', async () => {
  await boss.close();
  process.exit(0);
});
process.on('SIGINT', async () => {
  await boss.close();
  process.exit(0);
});
