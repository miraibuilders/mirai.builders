import PgBoss from 'pg-boss';
import { db } from '../db';
import {
  lbProspects,
  lbProspectSourceRecords,
  lbSources,
  lbSourceRuns,
  lbWebsiteChecks,
  lbWebsiteFindings,
  lbSignals,
  lbProspectScores,
  lbScoringConfigs,
  lbMessages,
  lbMessageEvents,
  lbHttpLog,
  lbProspectContacts,
  lbProspectDomains,
  lbConsentRecords,
  lbDncEntries,
  lbSequences,
  lbSequenceSteps,
  lbTemplates,
  lbSenderIdentities,
  lbEnrollments,
  lbPublicTokens,
  lbGateDecisions,
} from '../db/schema/leadbot';
import { eq, and, inArray, sql, or, isNull } from 'drizzle-orm';
import { computeScore, type EngineConfig, type ProspectFacts } from '../lib/leadbot/engine';
import { isPersonalNameLikeLocalPart } from '../lib/leadbot/scoring';
import { createHash, randomBytes } from 'crypto';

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
  'lb.tick.send',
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

const ALLOW_NETWORK = process.env.LEADBOT_ALLOW_NETWORK !== '0';
const FIXTURE_MODE = process.env.LEADBOT_FIXTURE_MODE === '1';
const USER_AGENT = process.env.LEADBOT_USER_AGENT || 'MIRAILabBot/1.0 (+https://mirai.builders/bot)';
const SCANNER_VERSION = '1.1.0';

function pickJob(input: any): any {
  return Array.isArray(input) ? input[0] : input;
}

function daysAgo(date: Date | null | undefined): number {
  if (!date) return 0;
  return Math.floor((Date.now() - new Date(date).getTime()) / 86_400_000);
}

function normalizeDomain(input: string | null | undefined): string | null {
  if (!input) return null;
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return null;
  let host = trimmed;
  try {
    host = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`).hostname;
  } catch {
    host = trimmed.replace(/^https?:\/\//, '').split('/')[0];
  }
  host = host.replace(/^www\./, '');
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) ? host : null;
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return '***';
  const visible = local.slice(0, 1);
  return `${visible}***@${domain}`;
}

async function fetchPage(url: string, timeoutMs = 6000) {
  if (!ALLOW_NETWORK) {
    return { ok: false, status: 0, headers: new Headers(), html: '', finalUrl: url, error: 'network_disabled' };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = Date.now();
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xhtml+xml' },
    });
    const html = (await res.text()).slice(0, 400_000);
    return { ok: res.ok, status: res.status, headers: res.headers, html, finalUrl: res.url || url, error: null as string | null, durationMs: Date.now() - startedAt };
  } catch (err) {
    return { ok: false, status: 0, headers: new Headers(), html: '', finalUrl: url, error: String(err), durationMs: Date.now() - startedAt };
  } finally {
    clearTimeout(timer);
  }
}

async function robotsDisallows(origin: string): Promise<boolean> {
  if (!ALLOW_NETWORK) return false;
  const res = await fetchPage(`${origin}/robots.txt`, 4000);
  if (!res.ok || !res.html) return false;
  const lines = res.html.split(/\r?\n/).map((l) => l.trim());
  let appliesToAll = false;
  for (const line of lines) {
    if (/^user-agent:\s*\*/i.test(line)) appliesToAll = true;
    else if (/^user-agent:/i.test(line)) appliesToAll = false;
    if (appliesToAll && /^disallow:\s*\/\s*$/i.test(line)) return true;
  }
  return false;
}

const FIXTURES = [
  {
    countryCode: 'JP',
    corpId: 'fixture-tokyo-001',
    name: '山田製作所株式会社',
    region: 'Tokyo (関東)',
    segment: 'manufacturing',
    employeeCount: 120,
    websiteUrl: 'https://example.com',
  },
  {
    countryCode: 'JP',
    corpId: 'fixture-osaka-002',
    name: '佐藤物流株式会社',
    region: 'Osaka (関西)',
    segment: 'logistics',
    employeeCount: 45,
    websiteUrl: null as string | null,
  },
  {
    countryCode: 'JP',
    corpId: 'fixture-nagano-003',
    name: '鈴木歯科クリニック',
    region: 'Nagano (中部)',
    segment: 'healthcare',
    employeeCount: 12,
    websiteUrl: null as string | null,
  },
];

async function ensureUnsubToken(opts: {
  prospectId: string;
  contactId: string;
  emailNorm: string;
  countryCode: string;
  businessName: string;
}): Promise<string> {
  const existing = await db
    .select()
    .from(lbPublicTokens)
    .where(and(eq(lbPublicTokens.kind, 'unsubscribe'), eq(lbPublicTokens.emailNorm, opts.emailNorm)))
    .limit(1);
  if (existing[0]) return existing[0].token;

  const token = randomBytes(24).toString('base64url');
  await db.insert(lbPublicTokens).values({
    token,
    kind: 'unsubscribe',
    countryCode: opts.countryCode as any,
    prospectId: opts.prospectId,
    contactId: opts.contactId,
    emailNorm: opts.emailNorm,
    businessName: opts.businessName,
    maskedEmail: maskEmail(opts.emailNorm),
    expiresAt: new Date(Date.now() + 180 * 86_400_000),
  });
  return token;
}

async function findDncMatch(opts: {
  prospectId: string;
  domain: string | null;
  emails: string[];
}): Promise<boolean> {
  const conditions: any[] = [];
  if (opts.emails.length > 0) {
    conditions.push(and(eq(lbDncEntries.matchType, 'email'), inArray(lbDncEntries.valueNorm, opts.emails)));
  }
  if (opts.domain) {
    conditions.push(and(eq(lbDncEntries.matchType, 'domain'), eq(lbDncEntries.valueNorm, opts.domain)));
  }
  conditions.push(and(eq(lbDncEntries.matchType, 'prospect'), eq(lbDncEntries.valueNorm, opts.prospectId)));
  const rows = await db
    .select({ id: lbDncEntries.id })
    .from(lbDncEntries)
    .where(
      and(
        or(...conditions),
        or(isNull(lbDncEntries.expiresAt), sql`${lbDncEntries.expiresAt} > now()`)
      )
    )
    .limit(1);
  return rows.length > 0;
}

// ============================================================================
// Orchestration: turn a "tick" into concrete child jobs
// ============================================================================
async function orchestrate(task: string): Promise<string[]> {
  const sent: string[] = [];

  if (task === 'discover') {
    const sources: any = await db.select().from(lbSources).where(eq(lbSources.status, 'enabled'));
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
      .limit(200);
    for (const p of prospects) {
      await boss.send('lb.score', { prospectId: p.id });
      sent.push(`score:${p.id}`);
    }
  } else if (task === 'queue') {
    const prospects: any = await db
      .select()
      .from(lbProspects)
      .where(and(inArray(lbProspects.scoreTier, ['A', 'B']), eq(lbProspects.status, 'confirmed')))
      .limit(100);
    for (const p of prospects) {
      await boss.send('lb.queue', { prospectId: p.id });
      sent.push(`queue:${p.id}`);
    }
  } else if (task === 'send') {
    const messages: any = await db
      .select()
      .from(lbMessages)
      .where(eq(lbMessages.status, 'approved'))
      .limit(100);
    for (const m of messages) {
      await boss.send('lb.send', { messageId: m.id });
      sent.push(`send:${m.id}`);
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
  for (const task of ['discover', 'score', 'queue', 'send', 'retention']) {
    boss.work(`lb.tick.${task}`, async (raw: any) => {
      const job = pickJob(raw);
      return { task: job?.data?.task || task, sent: await orchestrate(task) };
    });
  }

  boss.work('lb.discover', async (raw: any) => {
    const job = pickJob(raw);
    const { sourceId, countryCode, kind, params, cursor } = job.data;
    const runId = job.id;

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

    try {
      const sourceRows: any = await db.select().from(lbSources).where(eq(lbSources.id, sourceId)).limit(1);
      const source = sourceRows[0];
      if (!source) throw new Error(`Source ${sourceId} not found`);
      if (source.status !== 'enabled') throw new Error(`Source ${sourceId} is not enabled`);

      const useFixture = FIXTURE_MODE || String(source.adapterKey || '').startsWith('fixture');
      const records: any[] = useFixture ? FIXTURES.filter((f) => f.countryCode === countryCode) : [];

      let created = 0;
      let seen = 0;

      for (const rec of records) {
        seen += 1;
        const dedupKey = createHash('sha256')
          .update(`${countryCode}|${rec.name}|${rec.region || ''}`)
          .digest('hex');

        const existing: any = await db
          .select({ id: lbProspects.id })
          .from(lbProspects)
          .where(eq(lbProspects.dedupKey, dedupKey))
          .limit(1);

        if (existing[0]) {
          await db.update(lbProspects).set({ lastSeenAt: new Date() }).where(eq(lbProspects.id, existing[0].id));
          continue;
        }

        const [prospect] = await db
          .insert(lbProspects)
          .values({
            countryCode: rec.countryCode,
            status: 'discovered',
            corpIdScheme: 'fixture',
            corpId: rec.corpId,
            name: rec.name,
            nameCore: rec.name,
            segment: rec.segment,
            regionCode: rec.region,
            employeeCount: rec.employeeCount ?? null,
            websiteStatus: 'unknown',
            dedupKey,
            lastSeenAt: new Date(),
          } as any)
          .returning();

        await db
          .insert(lbProspectSourceRecords)
          .values({
            prospectId: prospect.id,
            sourceId,
            sourceRecordId: rec.corpId,
            sourceUrl: rec.websiteUrl,
            runId,
            fetchedAt: new Date(),
            licence: source.licence || 'fixture',
            payloadHash: createHash('sha256').update(JSON.stringify(rec)).digest('hex'),
            normalized: rec as any,
            raw: rec as any,
            isCurrent: true,
          } as any)
          .onConflictDoNothing();

        await boss.send('lb.resolve', { prospectId: prospect.id, countryCode, websiteUrl: rec.websiteUrl });
        created += 1;
      }

      await db
        .update(lbSourceRuns)
        .set({ status: 'succeeded', finishedAt: new Date(), created, seen, updated: 0 } as any)
        .where(eq(lbSourceRuns.id, runId));

      await db
        .update(lbSources)
        .set({ lastRunAt: new Date(), consecutiveFailures: 0 } as any)
        .where(eq(lbSources.id, sourceId));

      return { runId, created, seen };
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

  boss.work('lb.resolve', async (raw: any) => {
    const job = pickJob(raw);
    const { prospectId, websiteUrl } = job.data;
    const rows: any = await db.select().from(lbProspects).where(eq(lbProspects.id, prospectId)).limit(1);
    const p = rows[0];
    if (!p) return { resolved: false, prospectId };

    if (websiteUrl) {
      const domain = normalizeDomain(websiteUrl);
      if (domain && !p.primaryDomain) {
        await db.update(lbProspects).set({ primaryDomain: domain }).where(eq(lbProspects.id, prospectId));
      }
    }

    await boss.send('lb.identity', { prospectId });
    return { resolved: true, prospectId };
  });

  boss.work('lb.identity', async (raw: any) => {
    const job = pickJob(raw);
    const { prospectId } = job.data;
    await db.update(lbProspects).set({ lastEnrichedAt: new Date() }).where(eq(lbProspects.id, prospectId));
    await boss.send('lb.domain', { prospectId });
    return { prospectId };
  });

  boss.work('lb.domain', async (raw: any) => {
    const job = pickJob(raw);
    const { prospectId } = job.data;
    const rows: any = await db.select().from(lbProspects).where(eq(lbProspects.id, prospectId)).limit(1);
    const p = rows[0];
    if (!p) return { prospectId, domain: null };

    let domain = p.primaryDomain as string | null;
    if (!domain) {
      const basis: any = p.websiteBasis || {};
      domain = normalizeDomain(basis.websiteUrl || basis.url || null);
      if (domain) {
        await db.update(lbProspects).set({ primaryDomain: domain }).where(eq(lbProspects.id, prospectId));
        await db
          .insert(lbProspectDomains)
          .values({ prospectId, domain, url: `https://${domain}`, foundVia: 'source', verification: 'unverified', isPrimary: true } as any)
          .onConflictDoNothing();
      }
    }

    await boss.send('lb.sitecheck', { prospectId, domain });
    return { prospectId, domain };
  });

  boss.work('lb.sitecheck', async (raw: any) => {
    const job = pickJob(raw);
    const { prospectId } = job.data;
    const rows: any = await db.select().from(lbProspects).where(eq(lbProspects.id, prospectId)).limit(1);
    const p = rows[0];
    if (!p) return { prospectId, status: 'missing' };

    const domain = p.primaryDomain as string | null;
    if (!domain) {
      await db.update(lbProspects).set({ websiteStatus: 'no_site' }).where(eq(lbProspects.id, prospectId));
      await boss.send('lb.contacts', { prospectId, domain: null });
      return { prospectId, status: 'no_site' };
    }

    const origin = `https://${domain}`;
    const blocked = await robotsDisallows(origin);
    const startedAt = new Date();

    let status: string = 'unknown';
    let httpsOk = false;
    let httpStatus: number | null = null;
    let finalUrl: string | null = origin;
    let hasViewport = false;
    let generator: string | null = null;
    let securityHeaders: Record<string, boolean> = {};
    let websiteStatus: string = 'unknown';

    if (blocked) {
      status = 'robots_blocked';
      websiteStatus = 'has_site';
    } else {
      const res = await fetchPage(origin);
      httpStatus = res.status || null;
      finalUrl = res.finalUrl;
      httpsOk = res.ok && res.finalUrl.startsWith('https://');
      if (res.ok && res.html) {
        status = 'ok';
        websiteStatus = 'has_site';
        hasViewport = /<meta[^>]+name=["']viewport["']/i.test(res.html);
        const gen = res.html.match(/<meta[^>]+name=["']generator["'][^>]+content=["']([^"']+)["']/i);
        generator = gen ? gen[1] : null;
        securityHeaders = {
          hsts: res.headers.has('strict-transport-security'),
          csp: res.headers.has('content-security-policy'),
          xfo: res.headers.has('x-frame-options'),
          nosniff: res.headers.get('x-content-type-options') === 'nosniff',
        };
      } else if (res.status === 0) {
        status = 'dns_fail';
        websiteStatus = 'dead';
      } else if (res.status >= 400) {
        status = 'http_error';
        websiteStatus = 'dead';
      }
    }

    const [check] = await db
      .insert(lbWebsiteChecks)
      .values({
        prospectId,
        domain,
        scannerVersion: SCANNER_VERSION,
        startedAt,
        finishedAt: new Date(),
        status: status as any,
        finalUrl,
        httpStatus,
        httpsOk,
        hasViewportMeta: hasViewport,
        generator,
        securityHeaders,
        pagesFetched: status === 'ok' ? 1 : 0,
        summary: { blocked },
      } as any)
      .returning();

    if (generator && /wordpress|drupal|joomla|movable type|cms/i.test(generator)) {
      await db.insert(lbWebsiteFindings).values({
        checkId: check.id,
        prospectId,
        code: 'legacy_cms_footprint',
        severity: 'info',
        category: 'cms',
        evidence: { generator },
        observedAt: new Date(),
      } as any);
    }

    await db.update(lbProspects).set({ websiteStatus: websiteStatus as any }).where(eq(lbProspects.id, prospectId));
    await boss.send('lb.contacts', { prospectId, domain });
    return { prospectId, checkId: check.id, status };
  });

  boss.work('lb.contacts', async (raw: any) => {
    const job = pickJob(raw);
    const { prospectId, domain } = job.data;
    if (!domain) {
      await boss.send('lb.signals', { prospectId });
      return { prospectId, contactsFound: 0 };
    }

    const res = await fetchPage(`https://${domain}`);
    const emails = new Set<string>();
    if (res.html) {
      const matches = res.html.matchAll(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g);
      for (const m of matches) emails.add(m[1].toLowerCase());
    }

    let found = 0;
    for (const email of emails) {
      if (isPersonalNameLikeLocalPart(email)) continue;
      await db
        .insert(lbProspectContacts)
        .values({
          prospectId,
          kind: 'email',
          value: email,
          valueNorm: email,
          roleBased: true,
          personalNameLike: false,
          foundVia: 'web',
          foundOnUrl: res.finalUrl,
          publishedForBusiness: true,
          evidence: { source: 'homepage', observedAt: new Date().toISOString() },
          verification: 'syntax_ok',
          status: 'active',
        } as any)
        .onConflictDoNothing();
      found += 1;
    }

    await boss.send('lb.signals', { prospectId });
    return { prospectId, contactsFound: found };
  });

  boss.work('lb.signals', async (raw: any) => {
    const job = pickJob(raw);
    const { prospectId } = job.data;

    const checks: any = await db
      .select()
      .from(lbWebsiteChecks)
      .where(eq(lbWebsiteChecks.prospectId, prospectId))
      .orderBy(sql`${lbWebsiteChecks.startedAt} DESC`)
      .limit(1);
    const contacts: any = await db
      .select()
      .from(lbProspectContacts)
      .where(and(eq(lbProspectContacts.prospectId, prospectId), eq(lbProspectContacts.status, 'active')));

    const check = checks[0];
    let inserted = 0;

    async function addSignal(code: string, serviceLine: string, evidence: any) {
      await db
        .insert(lbSignals)
        .values({
          prospectId,
          code,
          serviceLine: serviceLine as any,
          evidenceClass: 'web_check',
          strength: '1',
          status: 'active',
          evidence,
          observedAt: new Date(),
          detectorVersion: 1,
        } as any)
        .onConflictDoNothing();
      inserted += 1;
    }

    if (check) {
      const headers: any = check.securityHeaders || {};
      if (!headers.hsts || !headers.csp) {
        await addSignal('missing_security_headers', 'website_build', { headers });
      }
      if (check.generator && /wordpress|drupal|joomla|movable type/i.test(String(check.generator))) {
        await addSignal('legacy_cms_footprint', 'website_build', { generator: check.generator });
      }
    }
    if (contacts.length > 0) {
      await addSignal('published_role_inbox', 'website_build', { count: contacts.length });
    }

    await boss.send('lb.score', { prospectId });
    return { prospectId, inserted };
  });

  boss.work('lb.score', async (raw: any) => {
    const job = pickJob(raw);
    const { prospectId } = job.data;

    const rows: any = await db.select().from(lbProspects).where(eq(lbProspects.id, prospectId)).limit(1);
    const p = rows[0];
    if (!p) return { scored: false, reason: 'not_found', prospectId };

    const configRows: any = await db
      .select()
      .from(lbScoringConfigs)
      .where(and(eq(lbScoringConfigs.countryCode, p.countryCode), eq(lbScoringConfigs.status, 'active')))
      .limit(1);
    const config = configRows[0] as any;

    const checks: any = await db
      .select()
      .from(lbWebsiteChecks)
      .where(eq(lbWebsiteChecks.prospectId, prospectId))
      .orderBy(sql`${lbWebsiteChecks.startedAt} DESC`)
      .limit(1);
    const check = checks[0];

    const contacts: any = await db
      .select()
      .from(lbProspectContacts)
      .where(and(eq(lbProspectContacts.prospectId, prospectId), eq(lbProspectContacts.status, 'active')));
    const emails = contacts.map((c: any) => c.valueNorm).filter(Boolean);

    const hasDnc = await findDncMatch({ prospectId, domain: p.primaryDomain || null, emails });
    if (hasDnc) {
      await db
        .update(lbProspectContacts)
        .set({ status: 'suppressed' })
        .where(and(eq(lbProspectContacts.prospectId, prospectId), eq(lbProspectContacts.kind, 'email')));
    }

    const headers: any = check?.securityHeaders || {};
    const facts: ProspectFacts = {
      websiteStatus: p.websiteStatus || 'unknown',
      hasSecurityHeaderGap: Boolean(check) && (!headers.hsts || !headers.csp),
      legacyCms: Boolean(check?.generator && /wordpress|drupal|joomla|movable type/i.test(String(check.generator))),
      hasRoleInbox: contacts.length > 0,
      recentRegistryUpdate: p.registeredOn ? daysAgo(new Date(p.registeredOn)) <= 90 : daysAgo(p.firstSeenAt) <= 30,
      segment: p.segment,
      region: p.regionCode,
      employeeCount: p.employeeCount,
      dnc: hasDnc ? 'suppressed' : 'clear',
      lane: p.status === 'needs_review' ? 'verify' : 'normal',
      confidence: check ? 0.8 : 0.6,
      lastSeenDaysAgo: daysAgo(p.lastSeenAt),
    };

    const result = computeScore(facts, (config?.config as Partial<EngineConfig>) || null);

    if (config) {
      await db
        .update(lbProspectScores)
        .set({ isCurrent: false })
        .where(and(eq(lbProspectScores.prospectId, prospectId), eq(lbProspectScores.isCurrent, true)));

      await db.insert(lbProspectScores).values({
        prospectId,
        configId: config.id,
        total: result.total.toFixed(2),
        tier: result.tier,
        confidence: result.confidence.toFixed(2),
        potential: result.sortKey.toFixed(2),
        breakdown: result.breakdown as any,
        inputsHash: createHash('sha256').update(JSON.stringify(facts)).digest('hex'),
        isCurrent: true,
      } as any);
    }

    const nextStatus =
      (result.tier === 'A' || result.tier === 'B') && p.status === 'discovered' ? 'needs_review' : p.status;

    await db
      .update(lbProspects)
      .set({
        scoreTotal: result.total.toFixed(2),
        scoreTier: result.tier,
        scoreConfidence: result.confidence.toFixed(2),
        scoreStale: false,
        status: nextStatus,
        lastEnrichedAt: new Date(),
      } as any)
      .where(eq(lbProspects.id, prospectId));

    return { scored: true, prospectId, total: result.total, tier: result.tier, dnc: hasDnc };
  });

  boss.work('lb.queue', async (raw: any) => {
    const job = pickJob(raw);
    const { prospectId } = job.data;

    const rows: any = await db.select().from(lbProspects).where(eq(lbProspects.id, prospectId)).limit(1);
    const p = rows[0];
    if (!p) return { queued: false, reason: 'not_found', prospectId };

    const contacts: any = await db
      .select()
      .from(lbProspectContacts)
      .where(and(eq(lbProspectContacts.prospectId, prospectId), eq(lbProspectContacts.status, 'active'), eq(lbProspectContacts.kind, 'email')))
      .limit(1);
    const contact = contacts[0];
    if (!contact) return { queued: false, reason: 'no_contact', prospectId };

    if (await findDncMatch({ prospectId, domain: p.primaryDomain || null, emails: [contact.valueNorm] })) {
      return { queued: false, reason: 'dnc', prospectId };
    }

    const seqRows: any = await db
      .select()
      .from(lbSequences)
      .where(and(eq(lbSequences.countryCode, p.countryCode), eq(lbSequences.status, 'active')))
      .limit(1);
    const sequence = seqRows[0];
    if (!sequence) return { queued: false, reason: 'no_active_sequence', prospectId };

    const stepRows: any = await db
      .select()
      .from(lbSequenceSteps)
      .where(eq(lbSequenceSteps.sequenceId, sequence.id))
      .orderBy(lbSequenceSteps.stepIndex)
      .limit(1);
    const step = stepRows[0];
    if (!step) return { queued: false, reason: 'no_step', prospectId };

    const senderRows: any = await db
      .select()
      .from(lbSenderIdentities)
      .where(and(eq(lbSenderIdentities.id, sequence.senderIdentityId), eq(lbSenderIdentities.status, 'active')))
      .limit(1);
    const sender = senderRows[0];
    if (!sender) return { queued: false, reason: 'sender_not_active', prospectId };

    const tplRows: any = await db.select().from(lbTemplates).where(eq(lbTemplates.id, step.templateId)).limit(1);
    const template = tplRows[0];
    if (!template) return { queued: false, reason: 'no_template', prospectId };

    const consentRows: any = await db
      .select()
      .from(lbConsentRecords)
      .where(and(eq(lbConsentRecords.emailNorm, contact.valueNorm), isNull(lbConsentRecords.withdrawnAt)))
      .limit(1);
    let consent = consentRows[0];
    if (!consent) {
      const inserted: any = await db
        .insert(lbConsentRecords)
        .values({
          countryCode: p.countryCode,
          contactId: contact.id,
          emailNorm: contact.valueNorm,
          basis: 'published_business_address' as any,
          evidenceType: 'website_published_role_inbox',
          evidence: { url: contact.foundOnUrl, observedAt: new Date().toISOString() },
          obtainedAt: new Date(),
          obtainedBy: 'worker',
          policyVersion: 1,
        } as any)
        .returning();
      consent = inserted[0];
    }

    let enrollment: any;
    const enrollRows: any = await db
      .select()
      .from(lbEnrollments)
      .where(and(eq(lbEnrollments.sequenceId, sequence.id), eq(lbEnrollments.contactId, contact.id)))
      .limit(1);
    if (enrollRows[0]) {
      enrollment = enrollRows[0];
    } else {
      const inserted: any = await db
        .insert(lbEnrollments)
        .values({
          sequenceId: sequence.id,
          prospectId,
          contactId: contact.id,
          consentRecordId: consent.id,
          status: 'pending_review',
          currentStep: step.stepIndex,
          enrolledBy: 'worker',
        } as any)
        .returning();
      enrollment = inserted[0];
    }

    const optoutToken = await ensureUnsubToken({
      prospectId,
      contactId: contact.id,
      emailNorm: contact.valueNorm,
      countryCode: p.countryCode,
      businessName: p.name,
    });
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || 'https://mirai.builders';
    const optoutUrl = `${appUrl}/u/${optoutToken}`;

    const replacements: Record<string, string> = {
      '{{business.name}}': p.name,
      '{{business.domain}}': p.primaryDomain || '',
      '{{business.region}}': p.regionCode || '',
      '{{contact.salutation}}': `${p.name} 御中`,
      '{{observation.sentence}}': `${p.name}のWeb公開情報をもとにご案内しています。`,
      '{{sender.name}}': sender.fromName,
      '{{sender.email}}': sender.fromEmail,
      '{{sender.address}}': sender.postalAddress || '',
      '{{optout_url}}': optoutUrl,
    };
    const render = (text: string) =>
      Object.entries(replacements).reduce((acc, [k, v]) => acc.split(k).join(v), text);
    const subject = render(template.subject || '');
    const bodyText = render(template.bodyText || '');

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
        status: 'pending_review',
        approvalMode: 'human',
        subject,
        bodyText,
        templateId: template.id,
        templateVersion: template.version,
        tokens: replacements,
        personalizationReasons: ['public role inbox', 'public website observation'],
      } as any)
      .returning();

    await db.insert(lbGateDecisions).values({
      stage: 'enroll',
      prospectId,
      contactId: contact.id,
      messageId: message.id,
      allowed: true,
      reasons: [{ name: 'consent_and_dnc_clear', passed: true, detail: 'Enrolled for human review' }],
      consentRecordId: consent.id,
    });

    return { queued: true, prospectId, messageId: message.id };
  });

  boss.work('lb.send', async (raw: any) => {
    const job = pickJob(raw);
    const { messageId } = job.data;

    const rows: any = await db.select().from(lbMessages).where(eq(lbMessages.id, messageId)).limit(1);
    const message = rows[0];
    if (!message) return { sent: false, reason: 'not_found', messageId };
    if (message.status !== 'approved') return { sent: false, reason: 'not_approved', messageId };

    const prospectRows: any = await db.select().from(lbProspects).where(eq(lbProspects.id, message.prospectId)).limit(1);
    const prospect = prospectRows[0];
    const emailNorm = message.toEmailNorm;
    if (!prospect || !emailNorm) {
      await db.update(lbMessages).set({ status: 'failed', error: 'missing_recipient' } as any).where(eq(lbMessages.id, messageId));
      return { sent: false, reason: 'missing_recipient', messageId };
    }

    if (await findDncMatch({ prospectId: message.prospectId, domain: prospect.primaryDomain || null, emails: [emailNorm] })) {
      await db.update(lbMessages).set({ status: 'suppressed', error: 'dnc_match' } as any).where(eq(lbMessages.id, messageId));
      await db.insert(lbMessageEvents).values({
        id: undefined as any,
        messageId,
        type: 'deferred',
        payload: { reason: 'dnc_match' },
        dedupeKey: `dnc-${messageId}`,
      } as any).onConflictDoNothing();
      return { sent: false, reason: 'dnc', messageId };
    }

    const consentRows: any = await db
      .select()
      .from(lbConsentRecords)
      .where(and(eq(lbConsentRecords.emailNorm, emailNorm), isNull(lbConsentRecords.withdrawnAt)))
      .limit(1);
    if (!consentRows[0]) {
      await db.update(lbMessages).set({ status: 'failed', error: 'no_consent' } as any).where(eq(lbMessages.id, messageId));
      return { sent: false, reason: 'no_consent', messageId };
    }

    const transport = process.env.EMAIL_TRANSPORT || 'dry_run';
    const allowLive = process.env.LEADBOT_ALLOW_LIVE_SEND === '1';
    const live = transport === 'smtp' && allowLive;

    if (!live) {
      await db.update(lbMessages).set({ status: 'sent', sentAt: new Date() } as any).where(eq(lbMessages.id, messageId));
      await db
        .insert(lbMessageEvents)
        .values({
          messageId,
          type: 'sent',
          payload: { transport, dryRun: true },
          dedupeKey: `sent-${messageId}-${Date.now()}`,
        } as any)
        .onConflictDoNothing();
      return { sent: true, messageId, dryRun: true };
    }

    try {
      const nodemailer = await import('nodemailer');
      const smtpUrl = process.env.SMTP_URL;
      if (!smtpUrl) throw new Error('SMTP_URL not configured');
      const url = new URL(smtpUrl);
      const tx = nodemailer.createTransport({
        host: url.hostname,
        port: parseInt(url.port, 10) || 587,
        secure: url.searchParams.get('tls') === 'true',
        requireTLS: url.searchParams.get('requireTLS') === 'true',
        auth: { user: decodeURIComponent(url.username), pass: decodeURIComponent(url.password) },
      });

      const senderRows: any = await db
        .select()
        .from(lbSenderIdentities)
        .where(eq(lbSenderIdentities.id, message.senderIdentityId))
        .limit(1);
      const sender = senderRows[0];
      const info = await tx.sendMail({
        from: `${sender?.fromName || 'MIRAI Lab'} <${sender?.fromEmail || process.env.CONTACT_FROM || ''}>`,
        to: emailNorm,
        replyTo: sender?.replyTo || undefined,
        subject: message.subject || '',
        text: message.bodyText || '',
        headers: {
          'List-Unsubscribe': `<${process.env.NEXT_PUBLIC_APP_URL || 'https://mirai.builders'}/bot>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      });

      await db
        .update(lbMessages)
        .set({ status: 'sent', sentAt: new Date(), providerMessageId: info.messageId, rfcMessageId: info.messageId } as any)
        .where(eq(lbMessages.id, messageId));
      await db
        .insert(lbMessageEvents)
        .values({ messageId, type: 'sent', payload: { transport }, dedupeKey: `sent-${messageId}-${Date.now()}` } as any)
        .onConflictDoNothing();
      return { sent: true, messageId };
    } catch (err) {
      await db.update(lbMessages).set({ status: 'failed', error: String(err) } as any).where(eq(lbMessages.id, messageId));
      throw err;
    }
  });

  boss.work('lb.imap', async () => ({ processed: 0, skipped: true }));

  boss.work('lb.retention', async () => {
    const cutoff = new Date(Date.now() - 90 * 86_400_000);
    await db.delete(lbHttpLog).where(sql`at < ${cutoff}`);
    await db.update(lbProspectSourceRecords).set({ raw: null } as any).where(sql`fetched_at < ${cutoff}`);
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

async function drainAndStop(timeoutMs = 120000): Promise<void> {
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
    const tasks =
      task === 'all' ? ['discover', 'score', 'queue', 'send', 'retention'] : [task];
    for (const t of tasks) {
      await boss.send(`lb.tick.${t}`, { task: t });
    }
    await drainAndStop();
    return;
  }

  await boss.schedule('lb.tick.discover' as any, '0 */6 * * *', { task: 'discover' });
  await boss.schedule('lb.tick.score' as any, '0 * * * *', { task: 'score' });
  await boss.schedule('lb.tick.queue' as any, '*/30 * * * *', { task: 'queue' });
  await boss.schedule('lb.tick.send' as any, '*/15 * * * *', { task: 'send' });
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
