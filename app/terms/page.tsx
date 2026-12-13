'use client';

import React from 'react';
import { SiteHeader } from '@/components/chrome/SiteHeader';
import { SiteFooter } from '@/components/chrome/SiteFooter';
import { PageMasthead } from '@/components/sections/PageMasthead';
import { useLocale } from '@/components/providers/LocaleProvider';

export default function TermsPage() {
  const { locale } = useLocale();

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main>
        <PageMasthead
          kickerEn="TERMS OF USE"
          kickerJa="利用規約"
          jaPrefix="本サイトの"
          jaBlue="ご利用条件"
          jaSuffix=""
          enPrefix=""
          enBlue="Terms of Use"
          enSuffix=""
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
                {locale === 'ja' ? '1. 無料Webサイト診断の適用範囲' : '1. Scope of the free health check'}
              </h2>
              <p>
                {locale === 'ja'
                  ? '無料Webサイト診断は、ご自身が管理権限を有するドメイン、または所有者から診断の許可を得たWebサイトに対してのみご依頼いただけます。公開情報の非侵入型点検結果を提供するものであり、すべての脆弱性の網羅を保証するものではありません。'
                  : 'You may request a free website health check only for domains you own or are authorized to evaluate. The passive report highlights publicly observable signals and does not replace a full authenticated penetration test.'}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-xl font-medium text-[#0A1530]">
                {locale === 'ja' ? '2. 実績記載の正確性について' : '2. Attribution of showcased work'}
              </h2>
              <p>
                {locale === 'ja'
                  ? '本サイトに掲載されている「チームメンバーによる厳選実績」は、MIRAI Lab設立前に各メンバーが主導・実装を担当した実務案件をもとに、守秘義務に配慮して再構成したものです。'
                  : 'Projects labeled "Selected work by our team" represent engagements led or implemented by our members prior to founding MIRAI Lab, presented with client confidentiality preserved.'}
              </p>
            </section>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
