'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import { motion } from 'motion/react';
import { SiteHeader } from '@/components/chrome/SiteHeader';
import { SiteFooter } from '@/components/chrome/SiteFooter';
import { PageMasthead } from '@/components/sections/PageMasthead';
import { FilamentMethod } from '@/components/sections/FilamentMethod';
import { ScopeHorizonPlanner } from '@/components/sections/ScopeHorizonPlanner';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { useLocale } from '@/components/providers/LocaleProvider';
import { SERVICES } from '@/lib/content/services';

export default function ServicesPage() {
  const { locale } = useLocale();

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main>
        <PageMasthead
          kickerEn="SERVICES"
          kickerJa="提供サービス"
          jaPrefix="今の業務を止めずに、"
          jaBlue="安全に前へ"
          jaSuffix="進める3つの専門領域。"
          enPrefix="Three disciplines built to move aging systems "
          enBlue="safely forward"
          enSuffix="."
          subtitle={{
            ja: 'システム開発、セキュリティ対策、業務AI・Web構築を別々の会社に発注する手間と分断をなくし、一気通貫で支援します。',
            en: 'Instead of coordinating separate vendors for development, security audits, and AI integration, work with one accountable engineering team.',
          }}
        />

        <section
          data-hour="day"
          className="bg-[#F5F8FD] text-[#0A1530] py-20 sm:py-28 lg:py-32 px-5 sm:px-10 lg:px-16"
        >
          <div className="mx-auto max-w-[1200px] space-y-8 lg:space-y-10">
            {SERVICES.map((service, sIdx) => (
              <motion.article
                key={service.slug}
                id={service.slug}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.48,
                  delay: sIdx * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="scroll-mt-24 rounded-2xl paper-card p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
              >
                <div className="lg:col-span-6">
                  <div className="flex items-center gap-2 text-xs font-mono-code text-[#1F55D6] mb-3">
                    <span>{service.number}</span>
                    <span aria-hidden="true">·</span>
                    <span>{service.kicker}</span>
                  </div>
                  <LocaleSwap>
                    <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0A1530]">
                      {service.title[locale]}
                    </h2>
                    <p
                      className={`mt-4 text-sm sm:text-base text-[#5B6B86] ${
                        locale === 'ja' ? 'jp-prose' : 'en-prose'
                      }`}
                    >
                      {service.overview[locale]}
                    </p>
                  </LocaleSwap>
                  <div className="mt-6">
                    <Link
                      href={`/services/${service.slug}`}
                      className="horizon-shimmer inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2A6BFF] hover:bg-[#1F55D6] text-white text-sm font-medium transition-colors group"
                    >
                      <span>
                        {locale === 'ja'
                          ? `${service.title.ja}の詳細を見る`
                          : `Explore ${service.title.en}`}
                      </span>
                      <ArrowRight
                        className="w-4 h-4 transition-transform group-hover:translate-x-[3px]"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-6 space-y-6">
                  <div>
                    <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-[#1F55D6] mb-3">
                      {locale === 'ja' ? '主な成果物・支援範囲' : 'Key deliverables'}
                    </h3>
                    <ul className="space-y-2.5">
                      {service.deliverables.map((item, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-sm text-[#0A1530]"
                        >
                          <Check
                            className="w-4 h-4 text-[#22C58B] mt-0.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{item[locale]}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-5 border-t border-[#C9D8F5]">
                    <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-[#5B6B86] mb-2.5">
                      {locale === 'ja' ? 'よくあるご相談' : 'Common starting points'}
                    </h3>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-[#5B6B86]">
                      {service.typicalProblems.map((prob, idx) => (
                        <li key={idx}>· {prob[locale]}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        <ScopeHorizonPlanner />
        <FilamentMethod />
      </main>
      <SiteFooter />
    </div>
  );
}
