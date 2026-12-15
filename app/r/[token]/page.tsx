'use client';

import React, { use } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import { Banner, ButtonLink } from '@/components/admin/ui';
import { PublicFrame } from '@/components/leadbot/PublicFrame';
import { useLeadBotStore } from '@/components/leadbot/LeadBotStoreProvider';
import { AuthWorkspacesProvider } from '@/components/providers/AuthWorkspacesProvider';
import { useLocale } from '@/components/providers/LocaleProvider';

function SignedRedirectContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const { locale } = useLocale();
  const { state } = useLeadBotStore();

  const record = state.publicTokens.find(
    (t) => t.token === token && t.kind === 'redirect' && t.targetUrl
  );

  if (!record || !record.targetUrl) {
    return (
      <PublicFrame
        title={locale === 'ja' ? 'リンク先を検証できません (404)' : 'Invalid redirect link (404)'}
        subtitle="Only signed URLs matching MIRAI Lab's allowlist are permitted."
      >
        <Banner tone="danger" title="Blocked unsigned redirect">
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Unknown or untrusted redirect token.</span>
          </span>
        </Banner>
        <Link href="/" className="text-xs font-semibold text-[#1F55D6] hover:underline">
          Return home
        </Link>
      </PublicFrame>
    );
  }

  return (
    <PublicFrame
      title={locale === 'ja' ? '署名付きリダイレクトの確認' : 'Verified link redirect'}
      subtitle={
        locale === 'ja'
          ? '安全なリンク遷移を確認しました。セキュリティスキャナの先読み（prefetch）による誤計測を防ぐため確認画面を表示しています。'
          : 'This destination passed signature allowlist checks and protects against automated email-scanner prefetch false clicks.'
      }
    >
      <div className="rounded-xl border border-[#DCE6F8] bg-[#F8FAFE] p-4 flex items-center gap-3 text-xs text-[#1B2B4B]">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
        <span className="font-mono-code truncate">{record.targetUrl}</span>
      </div>

      <ButtonLink href={record.targetUrl} variant="primary" className="w-full">
        <span>{locale === 'ja' ? '目的のページへ進む' : 'Continue to destination'}</span>
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </ButtonLink>
    </PublicFrame>
  );
}

export default function SignedRedirectPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <AuthWorkspacesProvider>
      <SignedRedirectContent params={params} />
    </AuthWorkspacesProvider>
  );
}
