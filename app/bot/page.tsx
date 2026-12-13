'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Bot, CheckCircle2, ShieldBan } from 'lucide-react';
import { Banner, Button, FormField, Input } from '@/components/admin/ui';
import { PublicFrame } from '@/components/leadbot/PublicFrame';
import { useLocale } from '@/components/providers/LocaleProvider';

export default function BotPage() {
  const { locale } = useLocale();

  const [domain, setDomain] = useState('');
  const [reason, setReason] = useState('Crawler & passive check opt-out');
  const [submittedDomain, setSubmittedDomain] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = domain.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
    if (!cleaned || !cleaned.includes('.')) {
      setError(locale === 'ja' ? '有効なドメイン名を入力してください。' : 'Enter a valid corporate domain.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/leadbot/public/domain-optout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: cleaned, note: reason }),
      });
      if (!res.ok) throw new Error('failed');
      setSubmittedDomain(cleaned);
      setDomain('');
    } catch {
      setError(locale === 'ja' ? '登録に失敗しました。再度お試しください。' : 'Could not register opt-out.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicFrame
      title={locale === 'ja' ? 'MIRAI Lab パッシブ診断クローラー (/bot)' : 'MIRAI Lab Passive Inspection Bot (/bot)'}
      subtitle={
        locale === 'ja'
          ? '公開企業のTLS証明書・HTTPセキュリティヘッダー・CMS基本構成を非侵入で確認し、安全性評価のみを行う軽量クローラーの説明およびドメイン除外窓口です。'
          : 'Transparent documentation and instant domain opt-out for MIRAI Lab non-intrusive passive website checks.'
      }
    >
      <div className="rounded-xl border border-[#DCE6F8] bg-[#F8FAFE] p-4 space-y-2 text-xs sm:text-sm text-[#2B3D5E]">
        <p className="inline-flex items-center gap-2 font-semibold text-[#0A1530]">
          <Bot className="w-4 h-4 text-[#2A6BFF]" aria-hidden="true" />
          <span>{locale === 'ja' ? 'アクセス原則と制御ポリシー' : 'Inspection rules & robots.txt compliance'}</span>
        </p>
        <ul className="list-disc pl-5 space-y-1 text-xs">
          <li>
            {locale === 'ja'
              ? 'robots.txt（User-agent: MIRAILabBot）を100%遵守します。'
              : 'Strictly honors robots.txt directives for User-agent: MIRAILabBot.'}
          </li>
          <li>
            {locale === 'ja'
              ? '脆弱性攻撃やフォーム送信・認証突破は一切行いません。HTTPレスポンスヘッダーのみを参照します。'
              : 'Zero intrusive scanning, zero form submissions, and strict per-host rate limits.'}
          </li>
          <li>
            {locale === 'ja'
              ? '個人名メールアドレスは収集対象外とし、公開されている部門代表窓口のみ参照します。'
              : 'Personal email addresses are automatically discarded.'}
          </li>
        </ul>
      </div>

      {submittedDomain && (
        <Banner tone="success" title={locale === 'ja' ? '除外登録完了' : 'Domain opt-out registered'}>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {submittedDomain} — {locale === 'ja' ? 'グローバルDNCリストへ即時反映されました。' : 'Added to permanent DNC suppression list.'}
            </span>
          </span>
        </Banner>
      )}

      {error && <Banner tone="danger">{error}</Banner>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField
          label={locale === 'ja' ? '除外対象ドメイン' : 'Domain to opt out'}
          htmlFor="bot-domain"
          required
        >
          <Input
            id="bot-domain"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="example.co.jp"
          />
        </FormField>

        <FormField
          label={locale === 'ja' ? '備考（任意）' : 'Notes (optional)'}
          htmlFor="bot-reason"
        >
          <Input
            id="bot-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </FormField>

        <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
          <ShieldBan className="w-4 h-4" aria-hidden="true" />
          <span>{locale === 'ja' ? 'ドメインのクロール・案内を停止' : 'Opt out domain permanently'}</span>
        </Button>
      </form>

      <div className="pt-2 border-t border-[#E5EEFB] flex flex-wrap justify-between gap-2 text-xs text-[#5B6B86]">
        <Link href="/privacy/leadbot" className="text-[#1F55D6] font-semibold hover:underline">
          {locale === 'ja' ? 'データ取扱い方針を読む' : 'Read privacy documentation'}
        </Link>
        <Link href="/privacy/request" className="text-[#1F55D6] font-semibold hover:underline">
          {locale === 'ja' ? 'データの開示・削除請求' : 'Submit privacy request'}
        </Link>
      </div>
    </PublicFrame>
  );
}
