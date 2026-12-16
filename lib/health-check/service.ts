import { randomBytes } from 'node:crypto';
import { db, healthCheckRequests } from '@/db';
import { and, eq, lt, or } from 'drizzle-orm';
import { runPassiveHealthCheck } from './scan';
import { assertPublicHostname } from './ssrf';
import { renderHealthCheckEmail, reportUrl } from './report';
import { sendTransactionalEmail } from '@/lib/email/transport';
import type { HealthCheckReport } from './types';

const CHECKS_PREVIEW = [
  { id: 'dns', ja: 'DNS / 到達性', en: 'DNS / reachability' },
  { id: 'tls', ja: 'SSL/TLS 証明書', en: 'SSL/TLS certificate' },
  { id: 'availability', ja: '到達性 / 応答速度', en: 'Availability / response' },
  { id: 'headers', ja: 'セキュリティヘッダー', en: 'Security headers' },
  { id: 'seo-meta', ja: '基本SEO / メタ情報', en: 'Basic SEO / metadata' },
  { id: 'mobile', ja: 'モバイル対応シグナル', en: 'Mobile readiness signals' },
  { id: 'tech', ja: '公開技術シグナル', en: 'Exposed technology signals' },
  { id: 'robots-sitemap', ja: 'robots.txt / sitemap', en: 'robots.txt / sitemap' },
  { id: 'exposure', ja: '公開パス露出チェック', en: 'Exposed path check' },
  { id: 'lighthouse', ja: 'Lighthouse（PageSpeed Insights）', en: 'Lighthouse (PageSpeed Insights)' },
];

export function makeReferenceId() {
  return `HC-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString('hex').toUpperCase()}`;
}
export function makeReportToken() {
  return randomBytes(24).toString('base64url');
}
export function checksPreview() { return CHECKS_PREVIEW; }

export async function createHealthCheckRequest(input: {
  domain: string;
  normalizedUrl: string;
  email: string;
  locale: 'ja' | 'en';
  requestedIp?: string | null;
  userAgent?: string | null;
}) {
  const url = new URL(input.normalizedUrl);
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('invalid_protocol');
  await assertPublicHostname(url.hostname);
  const referenceId = makeReferenceId();
  const reportToken = makeReportToken();
  const [row] = await db.insert(healthCheckRequests).values({
    referenceId,
    reportToken,
    domain: input.domain,
    normalizedUrl: input.normalizedUrl,
    email: input.email.toLowerCase(),
    locale: input.locale,
    status: 'queued',
    emailStatus: 'pending',
    requestedIp: input.requestedIp || null,
    userAgent: input.userAgent || null,
  }).returning();
  return row;
}

export async function getHealthCheckByToken(token: string) {
  const rows = await db.select().from(healthCheckRequests).where(eq(healthCheckRequests.reportToken, token)).limit(1);
  return rows[0] || null;
}

export async function getHealthCheckByReference(referenceId: string) {
  const rows = await db.select().from(healthCheckRequests).where(eq(healthCheckRequests.referenceId, referenceId)).limit(1);
  return rows[0] || null;
}

async function notifyInternal(report: HealthCheckReport) {
  const to = process.env.HEALTHCHECK_INTERNAL_NOTIFY_TO || process.env.CONTACT_TO || process.env.ADMIN_EMAIL;
  if (!to) return;
  const subject = `[MIRAI Health Check] ${report.domain} ${report.overallGrade || ''} (${report.referenceId})`;
  const text = `New health check completed\nDomain: ${report.domain}\nURL: ${report.normalizedUrl}\nEmail: ${report.email}\nGrade: ${report.overallGrade} (${report.summary.score}/100)\nRef: ${report.referenceId}\nReport: ${reportUrl(report.reportToken)}`;
  try { await sendTransactionalEmail({ to, subject, text }); } catch (e) { console.warn('[health-check] internal notify failed', e); }
}

export async function runAndDeliverHealthCheck(requestId: string, opts?: { sendReportEmail?: boolean; notifyInternal?: boolean }): Promise<HealthCheckReport | null> {
  const sendReportEmail = opts?.sendReportEmail ?? true;
  const notifyInternalEnabled = opts?.notifyInternal ?? true;
  const rows = await db.select().from(healthCheckRequests).where(eq(healthCheckRequests.id, requestId)).limit(1);
  const req = rows[0];
  if (!req) return null;
  if (req.status === 'completed' && req.reportHtml) {
    return toReport(req);
  }

  const claimed = await db.update(healthCheckRequests)
    .set({ status: 'running', updatedAt: new Date(), error: null })
    .where(and(eq(healthCheckRequests.id, requestId), or(eq(healthCheckRequests.status, 'queued'), eq(healthCheckRequests.status, 'failed'), eq(healthCheckRequests.status, 'running'))))
    .returning({ id: healthCheckRequests.id });
  if (claimed.length === 0) {
    const fresh = await db.select().from(healthCheckRequests).where(eq(healthCheckRequests.id, requestId)).limit(1);
    return fresh[0] ? toReport(fresh[0]) : null;
  }

  try {
    const result = await runPassiveHealthCheck(req.normalizedUrl, req.domain);
    const completedAt = new Date();
    const base: HealthCheckReport = {
      referenceId: req.referenceId,
      reportToken: req.reportToken,
      domain: req.domain,
      normalizedUrl: req.normalizedUrl,
      email: req.email,
      locale: (req.locale === 'en' ? 'en' : 'ja'),
      status: 'completed',
      overallGrade: result.overallGrade,
      checks: result.checks,
      lighthouse: result.lighthouse,
      summary: result.summary,
      createdAt: req.createdAt.toISOString(),
      completedAt: completedAt.toISOString(),
    };
    const email = renderHealthCheckEmail(base);

    await db.update(healthCheckRequests).set({
      status: 'completed',
      overallGrade: result.overallGrade,
      summary: result.summary as any,
      checks: result.checks as any,
      lighthouse: result.lighthouse as any,
      reportHtml: email.html,
      error: null,
      emailStatus: req.emailStatus === 'sent' ? 'sent' : 'pending_delivery',
      completedAt,
      updatedAt: new Date(),
    }).where(eq(healthCheckRequests.id, requestId));

    let emailStatus = req.emailStatus;
    let emailSentAt = req.emailSentAt;
    if (sendReportEmail && req.emailStatus !== 'sent') {
      try {
        const mail = await sendTransactionalEmail({
          to: req.email,
          subject: email.subject,
          text: email.text,
          html: email.html,
          replyTo: process.env.CONTACT_TO || process.env.CONTACT_FROM,
        });
        emailStatus = mail.delivered ? 'sent' : 'dry_run';
        emailSentAt = mail.delivered ? new Date() : null;
      } catch (mailErr) {
        emailStatus = `error:${String((mailErr as Error).message || mailErr).slice(0, 120)}`;
      }
      await db.update(healthCheckRequests).set({ emailStatus, emailSentAt, updatedAt: new Date() }).where(eq(healthCheckRequests.id, requestId));
    } else if (!sendReportEmail && req.emailStatus === 'pending') {
      emailStatus = 'skipped_admin';
      await db.update(healthCheckRequests).set({ emailStatus, updatedAt: new Date() }).where(eq(healthCheckRequests.id, requestId));
    }

    const finalRows = await db.select().from(healthCheckRequests).where(eq(healthCheckRequests.id, requestId)).limit(1);
    const finalReport = finalRows[0] ? toReport(finalRows[0]) : base;
    if (notifyInternalEnabled) await notifyInternal(finalReport);
    return finalReport;
  } catch (e) {
    await db.update(healthCheckRequests).set({ status: 'failed', error: String((e as Error).message || e).slice(0, 500), updatedAt: new Date() }).where(eq(healthCheckRequests.id, requestId));
    throw e;
  }
}

export function toReport(row: typeof healthCheckRequests.$inferSelect): HealthCheckReport {
  return {
    referenceId: row.referenceId,
    reportToken: row.reportToken,
    domain: row.domain,
    normalizedUrl: row.normalizedUrl,
    email: row.email,
    locale: row.locale === 'en' ? 'en' : 'ja',
    status: (row.status as HealthCheckReport['status']) || 'queued',
    overallGrade: row.overallGrade,
    checks: (row.checks as any) || [],
    lighthouse: (row.lighthouse as any) || {},
    summary: (row.summary as any) || { ja: '', en: '', score: 0 },
    createdAt: row.createdAt.toISOString(),
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
  };
}

export async function processQueuedHealthChecks(limit = 3) {
  const staleBefore = new Date(Date.now() - 10 * 60 * 1000);
  const rows = await db.select().from(healthCheckRequests)
    .where(or(eq(healthCheckRequests.status, 'queued'), and(eq(healthCheckRequests.status, 'running'), lt(healthCheckRequests.updatedAt, staleBefore))))
    .limit(limit);
  const results = [] as any[];
  for (const row of rows) {
    try {
      if (row.status === 'running') {
        await db.update(healthCheckRequests).set({ status: 'queued', updatedAt: new Date() }).where(eq(healthCheckRequests.id, row.id));
      }
      const report = await runAndDeliverHealthCheck(row.id);
      results.push({ id: row.id, referenceId: row.referenceId, ok: true, overallGrade: report?.overallGrade ?? null });
    } catch (e) {
      results.push({ id: row.id, referenceId: row.referenceId, ok: false, error: String((e as Error).message || e) });
    }
  }
  return { processed: results.length, results };
}

export function publicReportPayload(row: typeof healthCheckRequests.$inferSelect) {
  const report = toReport(row);
  return { ...report, email: undefined, reportUrl: reportUrl(row.reportToken) };
}
