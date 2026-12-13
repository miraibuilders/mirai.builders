'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { PublicFrame } from '@/components/leadbot/PublicFrame';
import { useLocale } from '@/components/providers/LocaleProvider';

export default function PrivacyLeadBotPage() {
  const { locale } = useLocale();

  return (
    <PublicFrame
      title={
        locale === 'ja'
          ? 'MIRAI Lab 法人情報収集・診断通知のプライバシー方針'
          : 'MIRAI Lab Lead Bot Privacy & Transparency Notice'
      }
      subtitle={
        locale === 'ja'
          ? '当社がB2B技術提案・パッシブWeb安全性診断のために利用する公開情報・法的根拠・保持期間・オプトアウト手続きを明示します。'
          : 'Purposes, official public data sources, retention periods, and your rights to object or erase business records.'
      }
    >
      <section className="space-y-2 text-xs sm:text-sm text-[#2B3D5E] leading-relaxed">
        <h2 className="font-semibold text-[#0A1530] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#2A6BFF]" aria-hidden="true" />
          <span>{locale === 'ja' ? '1. 利用目的とデータソース' : '1. Purposes & public sources'}</span>
        </h2>
        <p>
          {locale === 'ja'
            ? '国税庁法人番号公表サイト・経済産業省gBizINFO・商業登記オープンデータおよび対象企業の公開Webサイトの非侵入HTTPヘッダー検査のみを利用します。'
            : 'We aggregate official corporate registries (NTA Corporate Number, METI gBizINFO, Handelsregister) paired strictly with passive HTTP security posture checks.'}
        </p>
      </section>

      <section className="space-y-2 text-xs sm:text-sm text-[#2B3D5E] leading-relaxed">
        <h2 className="font-semibold text-[#0A1530]">
          {locale === 'ja' ? '2. 個人情報の非収集と保持期間' : '2. Role-only policy & retention windows'}
        </h2>
        <ul className="list-disc pl-5 space-y-1 text-xs">
          <li>
            {locale === 'ja'
              ? '個人の氏名を含むメールアドレスはシステム側で自動破棄し、法人部門窓口（info@ / security@ 等）のみを扱います。'
              : 'Personal-name email local parts are automatically dropped; only role-based corporate addresses are processed.'}
          </li>
          <li>
            {locale === 'ja'
              ? '候補企業レコード: 最大365日（DEは180日）／ 送信監査ログ: 730日 ／ 配信停止ハッシュ: 1825日'
              : 'Prospect records: max 365 days (180d in DE) · Send audit logs: 730 days · Suppression hashes: 1,825 days.'}
          </li>
        </ul>
      </section>

      <section className="space-y-2 text-xs sm:text-sm text-[#2B3D5E] leading-relaxed">
        <h2 className="font-semibold text-[#0A1530]">
          {locale === 'ja' ? '3. お問い合わせ・削除・配信停止窓口' : '3. Contact & rights'}
        </h2>
        <p className="text-xs">
          MIRAI Lab 合同会社（〒150-0002 東京都渋谷区渋谷2-24-12 渋谷スクランブルスクエア 39F） · privacy@mirailab.jp
        </p>
        <div className="flex flex-wrap gap-3 pt-2 text-xs font-semibold">
          <Link href="/privacy/request" className="text-[#1F55D6] hover:underline">
            {locale === 'ja' ? '開示・訂正・削除請求を送信する →' : 'Submit a privacy / erasure request →'}
          </Link>
          <Link href="/bot" className="text-[#1F55D6] hover:underline">
            {locale === 'ja' ? 'ドメイン単位でクロールを停止 (/bot) →' : 'Opt out your domain (/bot) →'}
          </Link>
        </div>
      </section>
    </PublicFrame>
  );
}
