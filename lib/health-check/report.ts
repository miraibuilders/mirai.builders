import { escapeHtml } from '@/lib/email/transport';
import type { HealthCheckReport, CheckResult } from './types';

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || process.env.SITE_URL || 'https://mirai.builders').replace(/\/$/, '');

function statusColor(status: CheckResult['status']) {
  switch (status) {
    case 'pass': return '#16a34a';
    case 'warn': return '#d97706';
    case 'fail': return '#dc2626';
    default: return '#64748b';
  }
}
function statusLabel(status: CheckResult['status'], locale: 'ja' | 'en') {
  const map = { pass: { ja: '良好', en: 'Pass' }, warn: { ja: '注意', en: 'Warn' }, fail: { ja: '要対応', en: 'Fail' }, info: { ja: '情報', en: 'Info' } } as const;
  return map[status][locale];
}

export function reportUrl(token: string) {
  return `${SITE_URL}/health-check/report/${encodeURIComponent(token)}`;
}

export function renderHealthCheckEmail(report: HealthCheckReport) {
  const locale = report.locale || 'ja';
  const url = reportUrl(report.reportToken);
  const subject = locale === 'ja'
    ? `【MIRAI Lab】無料Webサイト診断レポート（${report.domain} / 総合 ${report.overallGrade || '-'}）`
    : `[MIRAI Lab] Website health check report (${report.domain} / Grade ${report.overallGrade || '-'})`;
  const preheader = locale === 'ja'
    ? `${report.domain} の受動スキャン結果をお送りします。`
    : `Your passive scan results for ${report.domain} are ready.`;

  const rows = report.checks.map((c) => `
    <tr>
      <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;font-weight:600;color:#0f172a;">${escapeHtml(c.label[locale])}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;color:${statusColor(c.status)};font-weight:700;">${escapeHtml(statusLabel(c.status, locale))}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;color:#334155;">${escapeHtml(c.summary[locale])}</td>
    </tr>`).join('');

  const html = `<!doctype html><html><body style="margin:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</div>
  <div style="max-width:720px;margin:0 auto;padding:24px;">
    <div style="background:#0b1f4b;color:#fff;padding:20px 24px;border-radius:14px 14px 0 0;">
      <div style="font-size:12px;letter-spacing:.08em;opacity:.8;">MIRAI LAB / FREE HEALTH CHECK</div>
      <h1 style="margin:8px 0 0;font-size:24px;line-height:1.3;">${locale === 'ja' ? '無料Webサイト診断レポート' : 'Website Health Check Report'}</h1>
      <p style="margin:8px 0 0;opacity:.9;">${escapeHtml(report.domain)} · ${escapeHtml(report.normalizedUrl)}</p>
    </div>
    <div style="background:#ffffff;padding:24px;border:1px solid #e5e7eb;border-top:0;border-radius:0 0 14px 14px;">
      <p style="margin:0 0 16px;">${locale === 'ja'
        ? `公開情報のみを対象にした非侵入型（パッシブ）チェックを実施しました。参照ID: <strong>${escapeHtml(report.referenceId)}</strong>`
        : `We completed a passive, non-intrusive check using publicly available information only. Reference: <strong>${escapeHtml(report.referenceId)}</strong>`}</p>
      <div style="display:inline-block;padding:10px 14px;border-radius:10px;background:#eff6ff;color:#1d4ed8;font-weight:700;margin-bottom:16px;">
        ${locale === 'ja' ? `総合評価: ${escapeHtml(report.overallGrade || '-') } / ${report.summary.score}` : `Overall: ${escapeHtml(report.overallGrade || '-')} / ${report.summary.score}`}
      </div>
      <p style="margin:0 0 16px;color:#334155;">${escapeHtml(report.summary[locale])}</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">${rows}</table>
      <p style="margin:20px 0;">
        <a href="${url}" style="display:inline-block;background:#1d4ed8;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:700;">${locale === 'ja' ? '詳細レポートを開く' : 'Open full report'}</a>
      </p>
      <p style="margin:16px 0 0;font-size:12px;color:#64748b;line-height:1.7;">
        ${locale === 'ja'
          ? '※ 本レポートは公開情報に基づく簡易診断です。侵入テストや負荷試験は行っていません。改善の優先順位や実装支援が必要な場合は、このままご返信ください。'
          : 'This is a passive snapshot based on public signals only. No intrusive testing or load testing was performed. Reply to this email if you want help prioritizing fixes.'}
      </p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0;" />
      <p style="margin:0;font-size:12px;color:#64748b;">MIRAI Lab · <a href="${SITE_URL}" style="color:#1d4ed8;">mirai.builders</a></p>
    </div>
  </div></body></html>`;

  const text = [
    locale === 'ja' ? 'MIRAI Lab 無料Webサイト診断レポート' : 'MIRAI Lab Website Health Check Report',
    `${report.domain} (${report.normalizedUrl})`,
    `Reference: ${report.referenceId}`,
    locale === 'ja' ? `総合評価: ${report.overallGrade || '-'} / ${report.summary.score}` : `Overall: ${report.overallGrade || '-'} / ${report.summary.score}`,
    report.summary[locale],
    '',
    ...report.checks.map((c) => `- [${statusLabel(c.status, locale)}] ${c.label[locale]}: ${c.summary[locale]}`),
    '',
    (locale === 'ja' ? '詳細レポート: ' : 'Full report: ') + url,
    '',
    locale === 'ja'
      ? '※ 公開情報に基づく非侵入型の簡易診断です。侵入テスト/負荷試験は実施していません。'
      : 'Passive public-signal scan only. No intrusive/load testing performed.',
  ].join('\n');

  return { subject, html, text };
}
