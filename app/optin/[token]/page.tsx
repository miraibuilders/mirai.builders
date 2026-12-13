'use client';

import React, { use, useState } from 'react';
import { AlertCircle, CheckCircle2, MailCheck } from 'lucide-react';
import { Banner, Button } from '@/components/admin/ui';
import { PublicFrame } from '@/components/leadbot/PublicFrame';
import { useLeadBotStore } from '@/components/leadbot/LeadBotStoreProvider';
import { useLocale } from '@/components/providers/LocaleProvider';

export default function OptInPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const { locale } = useLocale();
  const { state, processPublicOptIn } = useLeadBotStore();
  const [done, setDone] = useState(false);

  const record = state.publicTokens.find(
    (t) => t.token === token && t.kind === 'optin'
  );

  if (!record) {
    return (
      <PublicFrame
        title={locale === 'ja' ? '無効な同意確認リンク (404)' : 'Invalid opt-in link (404)'}
        subtitle="Could not verify your consent token."
      >
        <Banner tone="danger" title="Token invalid">
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>No matching consent token found.</span>
          </span>
        </Banner>
      </PublicFrame>
    );
  }

  const completed = done || record.used;

  return (
    <PublicFrame
      title={locale === 'ja' ? '診断レポート受取の同意確認 (/optin)' : 'Confirm opt-in consent (/optin)'}
      subtitle={
        locale === 'ja'
          ? '以下の代表窓口宛に詳細セキュリティ診断PDFをお送りしてよろしいかご確認ください。'
          : 'Confirm below to receive full diagnostic findings and engineering recommendations.'
      }
    >
      <div className="rounded-xl border border-[#DCE6F8] bg-[#F8FAFE] p-4 space-y-1 text-sm">
        <p className="font-semibold text-[#0A1530]">{record.businessName}</p>
        <p className="font-mono-code text-xs text-[#1F55D6]">{record.maskedEmail}</p>
      </div>

      {completed ? (
        <Banner tone="success" title={locale === 'ja' ? '同意を記録しました' : 'Opt-in recorded'}>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {locale === 'ja'
                ? '明示的オプトイン同意を監査ログに記録しました。'
                : 'Explicit opt-in consent timestamp has been logged.'}
            </span>
          </span>
        </Banner>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            processPublicOptIn(token);
            setDone(true);
          }}
        >
          <Button type="submit" variant="primary" className="w-full">
            <MailCheck className="w-4 h-4" aria-hidden="true" />
            <span>
              {locale === 'ja' ? '診断レポートの送付に同意する' : 'Confirm opt-in consent'}
            </span>
          </Button>
        </form>
      )}
    </PublicFrame>
  );
}
