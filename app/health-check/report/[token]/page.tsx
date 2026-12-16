import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getHealthCheckByToken, toReport } from '@/lib/health-check/service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Website Health Check Report | MIRAI Lab',
  robots: { index: false, follow: false, noarchive: true },
};

function badge(status: string) {
  if (status === 'pass') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'warn') return 'bg-amber-50 text-amber-700 border-amber-200';
  if (status === 'fail') return 'bg-rose-50 text-rose-700 border-rose-200';
  return 'bg-slate-50 text-slate-700 border-slate-200';
}
function label(status: string, locale: 'ja' | 'en') {
  const m: any = { pass: { ja: '良好', en: 'Pass' }, warn: { ja: '注意', en: 'Warn' }, fail: { ja: '要対応', en: 'Fail' }, info: { ja: '情報', en: 'Info' } };
  return m[status]?.[locale] || status;
}

export default async function HealthCheckReportPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const row = await getHealthCheckByToken(token);
  if (!row) notFound();
  const report = toReport(row);
  const locale = report.locale;
  const pending = report.status === 'queued' || report.status === 'running';

  return (
    <main className="min-h-screen bg-[#F5F8FD] text-[#0A1530] px-4 py-10 sm:py-14">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="rounded-2xl border border-[#D4E0F5] bg-white p-6 sm:p-8 shadow-[0_8px_30px_-14px_rgba(3,9,22,0.12)]">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#1F55D6] uppercase">MIRAI Lab / Free Health Check</p>
          <h1 className="mt-3 font-display text-2xl sm:text-3xl font-semibold">{locale === 'ja' ? '無料Webサイト診断レポート' : 'Website Health Check Report'}</h1>
          <p className="mt-2 text-sm text-[#5B6B86]">{report.domain} · {report.normalizedUrl}</p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <span className="rounded-lg bg-[#EFF6FF] text-[#1D4ED8] px-3 py-2 font-semibold">{locale === 'ja' ? '総合評価' : 'Overall'}: {report.overallGrade || '-'} ({report.summary.score}/100)</span>
            <span className="rounded-lg bg-[#F8FAFE] border border-[#DCE6F8] px-3 py-2 text-[#334155]">Ref: {report.referenceId}</span>
            <span className="rounded-lg bg-[#F8FAFE] border border-[#DCE6F8] px-3 py-2 text-[#334155]">{report.status}</span>
          </div>
          <p className="mt-4 text-sm text-[#334155] leading-relaxed">{pending ? (locale === 'ja' ? 'スキャンを実行中です。通常1〜2分で完了します。このページを再読み込みしてください。' : 'Scan is running. It usually completes within 1-2 minutes. Refresh this page shortly.') : report.summary[locale]}</p>
          <p className="mt-2 text-xs text-[#64748B]">{locale === 'ja' ? '公開情報に基づく非侵入型（パッシブ）診断です。侵入テストや負荷試験は行っていません。' : 'Passive scan based on public signals only. No intrusive testing or load testing performed.'}</p>
        </div>

        <div className="rounded-2xl border border-[#D4E0F5] bg-white p-6 sm:p-8 shadow-[0_8px_30px_-14px_rgba(3,9,22,0.12)]">
          <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">{locale === 'ja' ? 'チェック結果' : 'Results'}</h2>{pending && <a href={`/health-check/report/${report.reportToken}`} className="text-xs font-medium text-[#1F55D6] underline underline-offset-4">{locale === 'ja' ? '更新する' : 'Refresh'}</a>}</div>
          <div className="mt-4 space-y-3">
            {report.checks.map((c) => (
              <div key={c.id} className="rounded-xl border border-[#E5EEFB] p-4">
                <div className="flex flex-wrap items-center gap-2 justify-between">
                  <div className="font-medium text-[#0A1530]">{c.label[locale]}</div>
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${badge(c.status)}`}>{label(c.status, locale)}</span>
                </div>
                <p className="mt-2 text-sm text-[#334155]">{c.summary[locale]}</p>
                {c.details && <pre className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-[#F8FAFC] border border-[#EDF2F7] p-3 text-xs text-[#475569]">{c.details}</pre>}
              </div>
            ))}
          </div>
        </div>

        {report.lighthouse && (report.lighthouse.performance != null || report.lighthouse.error) && (
          <div className="rounded-2xl border border-[#D4E0F5] bg-white p-6 sm:p-8 shadow-[0_8px_30px_-14px_rgba(3,9,22,0.12)]">
            <h2 className="text-lg font-semibold">Lighthouse / PageSpeed Insights</h2>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              {([
                ['Performance', report.lighthouse.performance],
                ['Accessibility', report.lighthouse.accessibility],
                ['Best Practices', report.lighthouse.bestPractices],
                ['SEO', report.lighthouse.seo],
              ] as const).map(([name, val]) => (
                <div key={name} className="rounded-xl border border-[#E5EEFB] bg-[#F8FAFE] p-4">
                  <div className="text-xs text-[#64748B]">{name}</div>
                  <div className="mt-1 text-2xl font-semibold text-[#0A1530]">{val ?? '-'}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs text-[#475569]">
              <div><span className="text-[#64748B]">LCP</span><div>{report.lighthouse.lcp || '-'}</div></div>
              <div><span className="text-[#64748B]">FCP</span><div>{report.lighthouse.fcp || '-'}</div></div>
              <div><span className="text-[#64748B]">TBT</span><div>{report.lighthouse.tbt || '-'}</div></div>
              <div><span className="text-[#64748B]">CLS</span><div>{report.lighthouse.cls || '-'}</div></div>
              <div><span className="text-[#64748B]">Speed Index</span><div>{report.lighthouse.speedIndex || '-'}</div></div>
            </div>
            {report.lighthouse.error && <p className="mt-3 text-xs text-amber-700">Lighthouse note: {report.lighthouse.error}</p>}
          </div>
        )}

        <div className="rounded-2xl border border-[#D4E0F5] bg-white p-6 sm:p-8 shadow-[0_8px_30px_-14px_rgba(3,9,22,0.12)]">
          <h2 className="text-lg font-semibold">{locale === 'ja' ? '次のステップ' : 'Next steps'}</h2>
          <p className="mt-3 text-sm text-[#334155] leading-relaxed">
            {locale === 'ja'
              ? '優先度の高い項目（要対応/注意）から順に、TLS・セキュリティヘッダー・公開パス・モバイル/速度・SEOメタ情報を整えると効果的です。MIRAI Lab は、この結果をもとに実装優先順位と安全な改修計画を日本語でご提案できます。'
              : 'Start with failing/warning items first: TLS, security headers, exposed paths, mobile/speed, and SEO metadata. MIRAI Lab can turn this into a prioritized, safe remediation plan.'}
          </p>
          <a href="/contact" className="mt-4 inline-flex rounded-xl bg-[#0A1530] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#142247]"> {locale === 'ja' ? 'MIRAI Lab に相談する' : 'Talk to MIRAI Lab'}</a>
        </div>
      </div>
    </main>
  );
}
