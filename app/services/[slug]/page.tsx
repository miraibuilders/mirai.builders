'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { SiteHeader } from '@/components/chrome/SiteHeader';
import { SiteFooter } from '@/components/chrome/SiteFooter';
import { PageMasthead } from '@/components/sections/PageMasthead';
import { MigrationWipe } from '@/components/sections/MigrationWipe';
import { useLocale } from '@/components/providers/LocaleProvider';
import { getServiceBySlug, SERVICES } from '@/lib/content/services';
import { CASE_STUDIES } from '@/lib/content/work';
import { WorkCard } from '@/components/sections/WorkShowcase';

export default function ServiceDetailPage() {
  const params = useParams<{ slug: string }>();
  const { locale } = useLocale();
  const service = getServiceBySlug(params?.slug ?? '') ?? SERVICES[0];
  const relatedWork = CASE_STUDIES.filter((c) => c.serviceLine === service.slug);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main>
        <PageMasthead
          kickerEn={`SERVICES · ${service.kicker}`}
          kickerJa={`サービス · ${service.title.ja}`}
          jaPrefix=""
          jaBlue={service.bluePhrase.ja}
          jaSuffix={` — ${service.headlineRest.ja}`}
          enPrefix=""
          enBlue={service.bluePhrase.en}
          enSuffix={` — ${service.headlineRest.en}`}
          subtitle={service.shortDesc}
        >
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/services"
              className="inline-flex items-center gap-2 text-xs font-medium text-[#7FA6FF] hover:text-[#F5F8FD] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{locale === 'ja' ? 'サービス一覧へ戻る' : 'All services'}</span>
            </Link>
            <span className="text-white/20" aria-hidden="true">
              /
            </span>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 text-xs font-medium text-[#F5F8FD] hover:text-[#7FA6FF] transition-colors"
            >
              <span>{locale === 'ja' ? 'この領域について相談する' : 'Discuss this service'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </PageMasthead>

        <section
          data-hour="day"
          className="bg-[#F5F8FD] text-[#0A1530] py-20 sm:py-28 px-5 sm:px-10 lg:px-16"
        >
          <div className="mx-auto max-w-[1200px] grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-7 space-y-6">
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0A1530]">
                {locale === 'ja' ? '私たちのアプローチ' : 'How we approach this work'}
              </h2>
              <p
                className={`text-base text-[#5B6B86] ${
                  locale === 'ja' ? 'jp-prose' : 'en-prose'
                }`}
              >
                {service.overview[locale]}
              </p>

              <div className="pt-4">
                <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-[#1F55D6] mb-4">
                  {locale === 'ja' ? '想定される課題' : 'Typical challenges we solve'}
                </h3>
                <ul className="space-y-3">
                  {service.typicalProblems.map((prob, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl paper-card px-5 py-4 text-sm text-[#0A1530]"
                    >
                      {prob[locale]}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl paper-card p-6 sm:p-8 space-y-6">
                <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-[#1F55D6]">
                  {locale === 'ja' ? '標準成果物' : 'Standard deliverables'}
                </h3>
                <ul className="space-y-4">
                  {service.deliverables.map((d, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm text-[#0A1530]">
                      <Check
                        className="w-4 h-4 text-[#22C58B] mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{d[locale]}</span>
                    </li>
                  ))}
                </ul>
                <div className="pt-6 border-t border-[#C9D8F5]">
                  <Link
                    href="/contact"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#2A6BFF] hover:bg-[#1F55D6] text-white text-sm font-medium transition-colors"
                  >
                    <span>
                      {locale === 'ja'
                        ? '現状について日本語で相談する'
                        : 'Talk through your setup'}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {relatedWork.length > 0 && (
            <div className="mx-auto max-w-[1200px] mt-20 pt-16 border-t border-[#C9D8F5]">
              <h2 className="font-display text-2xl font-medium text-[#0A1530] mb-8">
                {locale === 'ja'
                  ? '関連する実績（チームメンバーによる事例）'
                  : 'Related work by our team'}
              </h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
                {relatedWork.map((study) => (
                  <WorkCard key={study.slug} study={study} />
                ))}
              </div>
            </div>
          )}
        </section>

        {service.slug === 'engineering' && <MigrationWipe />}
      </main>
      <SiteFooter />
    </div>
  );
}
