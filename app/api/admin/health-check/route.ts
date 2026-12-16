import { NextRequest, NextResponse } from 'next/server';
import { requireStaff } from '@/lib/leadbot/guard';
import { normalizeWebsiteUrl } from '@/lib/validation';
import { createHealthCheckRequest, runAndDeliverHealthCheck } from '@/lib/health-check/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json().catch(() => ({}));
    const normalizedUrl = normalizeWebsiteUrl(String(body?.url || body?.websiteUrl || ''));
    if (!normalizedUrl) {
      return NextResponse.json({ error: 'Invalid URL' }, { status: 400 });
    }
    const domain = new URL(normalizedUrl).hostname.toLowerCase().replace(/^www\./, '');

    const internalEmail = process.env.HEALTHCHECK_INTERNAL_NOTIFY_TO || process.env.CONTACT_TO || process.env.ADMIN_EMAIL || 'contact@mirai.builders';
    const locale = body?.locale === 'en' ? 'en' : 'ja';
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'admin';

    const row = await createHealthCheckRequest({
      domain,
      normalizedUrl,
      email: internalEmail,
      locale,
      requestedIp: ip,
      userAgent: req.headers.get('user-agent'),
    });

    const report = await runAndDeliverHealthCheck(row.id, { sendReportEmail: false, notifyInternal: false });
    if (!report) return NextResponse.json({ error: 'Scan failed' }, { status: 500 });
    return NextResponse.json({
      ok: true,
      report: {
        referenceId: report.referenceId,
        reportToken: report.reportToken,
        reportUrl: `/health-check/report/${encodeURIComponent(report.reportToken)}`,
        domain: report.domain,
        normalizedUrl: report.normalizedUrl,
        status: report.status,
        overallGrade: report.overallGrade,
        summary: report.summary,
        checks: report.checks,
        lighthouse: report.lighthouse,
        createdAt: report.createdAt,
        completedAt: report.completedAt,
      },
    });
  } catch (e) {
    const msg = String((e as Error).message || e);
    if (msg.includes('private_') || msg.includes('invalid_host') || msg.includes('dns_not_found')) {
      return NextResponse.json({ error: 'Only public URLs can be scanned' }, { status: 400 });
    }
    console.error('[admin/health-check] failed', e);
    return NextResponse.json({ error: 'Scan failed' }, { status: 500 });
  }
}
