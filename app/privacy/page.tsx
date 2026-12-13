'use client';

import React from 'react';
import { SiteHeader } from '@/components/chrome/SiteHeader';
import { SiteFooter } from '@/components/chrome/SiteFooter';
import { PageMasthead } from '@/components/sections/PageMasthead';
import { useLocale } from '@/components/providers/LocaleProvider';

export default function PrivacyPage() {
  const { locale } = useLocale();

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main>
        <PageMasthead
          kickerEn="PRIVACY POLICY"
          kickerJa="個人情報保護方針"
          jaPrefix=""
          jaBlue="プライバシー"
          jaSuffix="の取り扱いについて"
          enPrefix=""
          enBlue="Privacy Policy"
          enSuffix=" & Data Handling"
          subtitle={{
            ja: '最終更新日: 2026年12月1日',
            en: 'Last updated: December 1, 2026',
          }}
        />

        <section
          data-hour="day"
          className="bg-[#F5F8FD] text-[#0A1530] py-20 sm:py-28 px-5 sm:px-10 lg:px-16"
        >
          <div
            className={`mx-auto max-w-[680px] space-y-8 text-sm sm:text-base text-[#0A1530]/90 ${
              locale === 'ja' ? 'jp-prose' : 'en-prose'
            }`}
          >
            <section className="space-y-2">
              <h2 className="font-display text-xl font-medium text-[#0A1530]">
                {locale === 'ja' ? '1. 取得する情報と利用目的' : '1. Information we collect'}
              </h2>
              <p>
                {locale === 'ja'
                  ? 'MIRAI Labは、お問い合わせフォームおよび無料Webサイト診断フォームを通じてご提供いただいた氏名、会社名、メールアドレス、電話番号、対象URLを、ご相談への回答および診断結果のご案内にのみ利用いたします。'
                  : 'MIRAI Lab collects only the details you submit through our contact and free website health-check forms—name, company, email, optional phone, and target URL—solely to respond to your inquiry or deliver your passive scan report.'}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-medium text-[#0A1530]">
                {locale === 'ja' ? '2. 第三者提供およびAI学習への非利用' : '2. Third-party sharing & zero AI training'}
              </h2>
              <p>
                {locale === 'ja'
                  ? '法令に基づく場合を除き、ご本人の同意なく個人情報を第三者へ提供いたしません。また、お客様からお預かりしたソースコード、社内資料、問い合わせ内容を外部の汎用AIモデルの学習データに利用することは一切ありません。'
                  : 'We never sell or share your personal details with third parties except as required by law, and client data or source code is never used to train external AI models.'}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-medium text-[#0A1530]">
                {locale === 'ja' ? '3. 安全管理措置と開示・削除請求' : '3. Security & deletion requests'}
              </h2>
              <p>
                {locale === 'ja'
                  ? 'お預かりした情報は暗号化された通信およびアクセス制御された環境で管理します。保有個人データの開示・訂正・削除をご希望の場合は、お問い合わせページよりご連絡ください。'
                  : 'All records are protected in transit and at rest with strict least-privilege access. You may request access, correction, or deletion of your information at any time via our contact page.'}
              </p>
            </section>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
