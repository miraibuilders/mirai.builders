import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/config/metadata';
import { HealthCheckComposer } from '@/components/hero/HealthCheckComposer';

export const metadata: Metadata = createPageMetadata({
  title: '無料Webサイト診断（パッシブ・セキュリティ/SEO/Lighthouse）',
  description: 'URLを入力するだけで、SSL/TLS・セキュリティヘッダー・SEOメタ・モバイル対応・公開パス露出・Lighthouse（PageSpeed Insights）を非侵入で確認し、結果をメールでお届けします。',
  path: '/health-check',
});

export default function HealthCheckPage() {
  return (
    <main className="min-h-screen bg-[#040C1E] text-white px-4 py-16 sm:py-24">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-semibold tracking-[0.16em] text-[#7FA6FF] uppercase">Free Tool</p>
        <h1 className="mt-4 font-display text-3xl sm:text-5xl font-semibold tracking-tight">無料Webサイト診断</h1>
        <p className="mt-4 max-w-2xl text-sm sm:text-base text-[#B4C4DE] leading-relaxed">
          公開情報のみを使った非侵入型（パッシブ）チェックです。SSL/TLS、セキュリティヘッダー、SEOメタ情報、モバイル対応シグナル、robots/sitemap、公開パス露出、Lighthouse（PageSpeed Insights）を確認し、レポートをメールでお送りします。
        </p>
        <div className="mt-8">
          <HealthCheckComposer />
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-3 text-sm text-[#C7D5EA]">
          <div className="rounded-xl border border-white/10 bg-white/5 p-4"><div className="font-medium text-white">非侵入・安全</div><p className="mt-2 text-[#A9BAD4]">攻撃や負荷試験は行いません。公開ページとHTTPヘッダーを確認します。</p></div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4"><div className="font-medium text-white">実用的なレポート</div><p className="mt-2 text-[#A9BAD4]">総合評価、改善ポイント、Lighthouse指標を1つのレポートにまとめます。</p></div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-4"><div className="font-medium text-white">日本語対応</div><p className="mt-2 text-[#A9BAD4]">結果は日本語/英語で確認でき、必要に応じてMIRAI Labが優先順位付けを支援します。</p></div>
        </div>
      </div>
    </main>
  );
}
