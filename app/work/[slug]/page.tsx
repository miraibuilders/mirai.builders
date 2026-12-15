'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { SiteHeader } from '@/components/chrome/SiteHeader';
import { SiteFooter } from '@/components/chrome/SiteFooter';
import { PageMasthead } from '@/components/sections/PageMasthead';
import { useLocale } from '@/components/providers/LocaleProvider';
import { CASE_STUDIES, getCaseStudyBySlug } from '@/lib/content/work';

export default function CaseStudyDetailPage() {
  const params = useParams<{ slug: string }>();
  const { locale } = useLocale();
  const study = getCaseStudyBySlug(params?.slug ?? '') ?? CASE_STUDIES[0];

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main>
        <PageMasthead
          kickerEn={study.attribution.en.toUpperCase()}
          kickerJa={study.attribution.ja}
          jaPrefix=""
          jaBlue={study.bluePhrase.ja}
          jaSuffix={` — ${study.clientIndustry.ja}`}
          enPrefix=""
          enBlue={study.bluePhrase.en}
          enSuffix={` — ${study.clientIndustry.en}`}
          subtitle={study.title}
        >
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#8FA3C4]">
            <Link
              href="/work"
              className="inline-flex items-center gap-2 text-[#7FA6FF] hover:text-[#F5F8FD] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{locale === 'ja' ? '実績一覧へ' : 'All selected work'}</span>
            </Link>
            <span aria-hidden="true">·</span>
            <span>
              {locale === 'ja' ? '期間' : 'Timeframe'}: {study.timeframe[locale]}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {locale === 'ja' ? '担当' : 'Role'}: {study.role[locale]}
            </span>
          </div>
        </PageMasthead>

        <section
          data-hour="day"
          className="bg-[#F5F8FD] text-[#0A1530] py-20 sm:py-28 px-5 sm:px-10 lg:px-16"
        >
          <div className="mx-auto max-w-[1200px] space-y-14">
            {/* Summary + Outcome */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-8">
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0A1530]">
                  {locale === 'ja' ? '背景と課題の整理' : 'Context & scope'}
                </h2>
                <p
                  className={`mt-4 text-base text-[#5B6B86] ${
                    locale === 'ja' ? 'jp-prose' : 'en-prose'
                  }`}
                >
                  {study.summary[locale]}
                </p>
              </div>
              <div className="lg:col-span-4 rounded-2xl paper-card p-6">
                <div className="font-display text-4xl font-medium text-[#1F55D6] tabular-nums">
                  {study.outcomeMetric.value}
                </div>
                <p className="mt-2 text-sm text-[#5B6B86]">
                  {study.outcomeMetric.label[locale]}
                </p>
                <div className="mt-4 pt-4 border-t border-[#C9D8F5] text-xs font-mono-code text-[#5B6B86]">
                  {study.stack.join(' · ')}
                </div>
              </div>
            </div>

            {/* Before vs After */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-2xl paper-card p-6 sm:p-8">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#5B6B86] mb-3">
                  BEFORE / {locale === 'ja' ? '導入前の状態' : 'INITIAL STATE'}
                </p>
                <p
                  className={`text-sm sm:text-base text-[#0A1530] ${
                    locale === 'ja' ? 'jp-prose' : 'en-prose'
                  }`}
                >
                  {study.beforeState[locale]}
                </p>
              </div>

              <div className="rounded-2xl paper-card p-6 sm:p-8">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#1F55D6] mb-3">
                  AFTER / {locale === 'ja' ? '刷新後の状態' : 'MODERNIZED STATE'}
                </p>
                <p
                  className={`text-sm sm:text-base text-[#0A1530] ${
                    locale === 'ja' ? 'jp-prose' : 'en-prose'
                  }`}
                >
                  {study.afterState[locale]}
                </p>
              </div>
            </div>

            {/* Tilted Screen Frame Preview */}
            <div className="rounded-2xl bg-[#030916] p-6 sm:p-10 text-[#F5F8FD]">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <span className="text-xs font-mono-code text-[#7FA6FF]">
                  {study.screenPreview.caption[locale]}
                </span>
                <span className="text-xs font-mono-code text-[#22C58B]">
                  {study.screenPreview.highlightStatus}
                </span>
              </div>
              <div className="rounded-xl border border-white/15 bg-[#071430]">
                <div className="overflow-x-auto overscroll-x-contain [webkit-overflow-scrolling:touch] p-5">
                  <table className="w-full min-w-[560px] text-left text-xs sm:text-sm font-mono-code tabular-nums">
                    <thead>
                      <tr className="text-[#8FA3C4] border-b border-white/10">
                        {study.screenPreview.tableHeaders.map((h, i) => (
                          <th key={i} className="py-2.5 pr-4 font-medium whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {study.screenPreview.rows.map((r, i) => (
                        <tr key={i}>
                          <td className="py-3 pr-4 text-[#F5F8FD] whitespace-nowrap">{r[0]}</td>
                          <td className="py-3 pr-4 text-[#8FA3C4] whitespace-nowrap">{r[1]}</td>
                          <td className="py-3 text-[#7FA6FF] whitespace-nowrap">{r[2]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="border-t border-white/10 px-5 py-2.5 text-[11px] text-[#8FA3C4] sm:hidden">
                  {locale === 'ja' ? '横にスクロールして確認できます' : 'Swipe horizontally to view all columns'}
                </p>
              </div>
            </div>

            {/* Architecture Notes */}
            <div className="rounded-2xl paper-card p-6 sm:p-8">
              <h3 className="font-display text-xl font-medium text-[#0A1530] mb-5">
                {locale === 'ja' ? '設計上の工夫' : 'Architecture notes'}
              </h3>
              <ul className="space-y-3">
                {study.architectureNotes.map((note, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-sm sm:text-base text-[#5B6B86]"
                  >
                    <Check
                      className="w-4 h-4 text-[#22C58B] mt-1 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{note[locale]}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 pt-6 border-t border-[#C9D8F5] flex flex-wrap items-center justify-between gap-4">
                <span className="text-sm text-[#5B6B86]">
                  {locale === 'ja'
                    ? '類似のシステム課題をお持ちですか？'
                    : 'Facing a similar system constraint?'}
                </span>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2A6BFF] hover:bg-[#1F55D6] text-white text-sm font-medium transition-colors"
                >
                  <span>{locale === 'ja' ? '技術相談を予約する' : 'Discuss your system'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
