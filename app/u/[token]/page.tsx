'use client';

import React, { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, MailX } from 'lucide-react';
import { Banner, Button } from '@/components/admin/ui';
import { PublicFrame } from '@/components/leadbot/PublicFrame';
import { useLocale } from '@/components/providers/LocaleProvider';

interface TokenInfo {
  businessName: string | null;
  maskedEmail: string | null;
  used: boolean;
}

export default function UnsubscribePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const { locale } = useLocale();
  const [info, setInfo] = useState<TokenInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/leadbot/public/unsubscribe?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('invalid');
        return res.json();
      })
      .then((data) => {
        if (active) setInfo(data);
      })
      .catch(() => {
        if (active) setInfo(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const handleUnsubscribe = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/leadbot/public/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) throw new Error('failed');
      setConfirmed(true);
    } catch {
      setError(
        locale === 'ja'
          ? '配信停止の処理に失敗しました。時間をおいて再度お試しください。'
          : 'Could not process unsubscribe. Please try again shortly.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <PublicFrame title={locale === 'ja' ? '確認中…' : 'Verifying…'} subtitle="">
        <Banner tone="info" title="…">
          <span>Loading</span>
        </Banner>
      </PublicFrame>
    );
  }

  if (!info) {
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

  const alreadyDone = confirmed || info.used;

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
        <p className="font-semibold text-[#0A1530]">{info.businessName}</p>
        <p className="font-mono-code text-xs text-[#1F55D6]">{info.maskedEmail}</p>
      </div>

      {error && <Banner tone="danger">{error}</Banner>}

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
        <Button
          type="button"
          variant="destructive"
          className="w-full"
          disabled={submitting}
          onClick={handleUnsubscribe}
        >
          <MailX className="w-4 h-4" aria-hidden="true" />
          <span>
            {locale === 'ja'
              ? 'ワンクリックで配信を停止する'
              : 'Confirm one-click unsubscribe'}
          </span>
        </Button>
      )}
    </PublicFrame>
  );
}
