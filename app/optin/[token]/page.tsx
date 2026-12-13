'use client';

import React, { use, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, MailCheck } from 'lucide-react';
import { Banner, Button } from '@/components/admin/ui';
import { PublicFrame } from '@/components/leadbot/PublicFrame';
import { useLocale } from '@/components/providers/LocaleProvider';

interface TokenInfo {
  businessName: string | null;
  maskedEmail: string | null;
  used: boolean;
}

export default function OptInPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const { locale } = useLocale();
  const [info, setInfo] = useState<TokenInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch(`/api/leadbot/public/optin?token=${encodeURIComponent(token)}`)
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

  const handleOptIn = async () => {
    setError('');
    try {
      const res = await fetch('/api/leadbot/public/optin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) throw new Error('failed');
      setDone(true);
    } catch {
      setError(
        locale === 'ja'
          ? '同意の記録に失敗しました。時間をおいて再度お試しください。'
          : 'Could not record consent. Please try again shortly.'
      );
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

  const completed = done || info.used;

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
        <p className="font-semibold text-[#0A1530]">{info.businessName}</p>
        <p className="font-mono-code text-xs text-[#1F55D6]">{info.maskedEmail}</p>
      </div>

      {error && <Banner tone="danger">{error}</Banner>}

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
        <Button type="button" variant="primary" className="w-full" onClick={handleOptIn}>
          <MailCheck className="w-4 h-4" aria-hidden="true" />
          <span>
            {locale === 'ja' ? '診断レポートの送付に同意する' : 'Confirm opt-in consent'}
          </span>
        </Button>
      )}
    </PublicFrame>
  );
}
