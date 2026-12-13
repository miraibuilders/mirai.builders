'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, MailX } from 'lucide-react';
import { Banner, Button } from '@/components/admin/ui';
import { PublicFrame } from '@/components/leadbot/PublicFrame';
import { useLeadBotStore } from '@/components/leadbot/LeadBotStoreProvider';
import { useLocale } from '@/components/providers/LocaleProvider';

export default function UnsubscribePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const { locale } = useLocale();
  const { state, processPublicUnsubscribe } = useLeadBotStore();
  const [confirmed, setConfirmed] = useState(false);

  const record = state.publicTokens.find(
    (t) => t.token === token && t.kind === 'unsubscribe'
  );

  // Clean 404 / tampered token error without exposing any PII
  if (!record) {
    return (
      <PublicFrame
        title={locale === 'ja' ? '無効または期限切れのリンクです' : 'Invalid or expired opt-out token (404)'}
        subtitle={
          locale === 'ja'
            ? '指定された配信停止トークンは検証できませんでした。URLが改ざんされているか無効です。'
            : 'The unsubscribe token could not be verified. No email or organization details are exposed.'
        }
      >
        <Banner tone="danger" title="404 · Token signature invalid">
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>No matching signed token found.</span>
          </span>
        </Banner>
        <Link href="/bot" className="text-xs font-semibold text-[#1F55D6] hover:underline inline-block">
          {locale === 'ja' ? 'ドメイン単位の配信停止窓口 (/bot)' : 'Use domain opt-out form (/bot)'}
        </Link>
      </PublicFrame>
    );
  }

  const alreadyDone = confirmed || record.used;

  return (
    <PublicFrame
      title={locale === 'ja' ? 'メール配信の停止 (Opt-out)' : 'Unsubscribe from MIRAI Lab outreach'}
      subtitle={
        locale === 'ja'
          ? '以下のマスキングされた宛先への今後のご案内をワンクリックで停止します。'
          : 'Confirm below to immediately suppress future automated outreach to this address.'
      }
    >
      <div className="rounded-xl border border-[#DCE6F8] bg-[#F8FAFE] p-4 space-y-1 text-sm">
        <p className="text-xs text-[#5B6B86]">{locale === 'ja' ? '対象法人・宛先' : 'Masked recipient'}</p>
        <p className="font-semibold text-[#0A1530]">{record.businessName}</p>
        <p className="font-mono-code text-xs text-[#1F55D6]">{record.maskedEmail}</p>
      </div>

      {alreadyDone ? (
        <Banner tone="success" title={locale === 'ja' ? '配信停止が完了しました' : 'Unsubscribed successfully'}>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {locale === 'ja'
                ? 'この宛先に対する今後の送信予約およびシーケンス登録をすべて停止しました。'
                : 'Active sequence enrollments have been halted and future messages suppressed.'}
            </span>
          </span>
        </Banner>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            processPublicUnsubscribe(token);
            setConfirmed(true);
          }}
        >
          <Button type="submit" variant="destructive" className="w-full">
            <MailX className="w-4 h-4" aria-hidden="true" />
            <span>
              {locale === 'ja'
                ? 'ワンクリックで配信を停止する'
                : 'Confirm one-click unsubscribe'}
            </span>
          </Button>
        </form>
      )}
    </PublicFrame>
  );
}
