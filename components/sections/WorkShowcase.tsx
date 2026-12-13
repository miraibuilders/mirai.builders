'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { BlueVoiceHeading } from '@/components/brand/BlueVoiceHeading';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { CASE_STUDIES, type CaseStudy } from '@/lib/content/work';

export function WorkCard({
  study,
  index = 0,
  immediate = false,
}: {
  study: CaseStudy;
  index?: number;
  immediate?: boolean;
}) {
  const { locale } = useLocale();

  return (
    <motion.div
      initial={immediate ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: 0.48,
        delay: (index % 2) * 0.08,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="h-full"
    >
      <Link
        href={`/work/${study.slug}`}
        className="group relative h-full rounded-2xl paper-card p-6 sm:p-8 flex flex-col justify-between overflow-hidden"
      >
        <div className="flex-1 flex flex-col">
          {/* Clean unboxed metadata (Zero-Pill Discipline) */}
          <LocaleSwap>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B6B86] mb-3">
              <span className="font-medium text-[#1F55D6]">{study.attribution[locale]}</span>
              <span aria-hidden="true">·</span>
              <span>{study.clientIndustry[locale]}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-code tabular-nums">{study.timeframe[locale]}</span>
            </div>

            <div className="flex items-start justify-between gap-4">
              <h3
                className={`font-display text-xl sm:text-2xl font-medium text-[#0A1530] group-hover:text-[#1F55D6] transition-colors ${
                  locale === 'ja' ? 'jp-headline' : 'en-headline'
                }`}
              >
                {study.title[locale]}
              </h3>
              <ArrowUpRight
                className="w-5 h-5 text-[#5B6B86] group-hover:text-[#1F55D6] shrink-0 mt-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </div>

            <p
              className={`mt-3 text-sm text-[#5B6B86] ${
                locale === 'ja' ? 'jp-prose' : 'en-prose'
              }`}
            >
              {study.summary[locale]}
            </p>
          </LocaleSwap>
        </div>

        {/* Flush Architectural Satin Screen Frame */}
        <div className="mt-7">
          <div className="work-screen-frame relative overflow-hidden rounded-xl border border-[#1B2B4B]/20 bg-[#050E24] p-4 sm:p-5 text-[#F5F8FD]">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 inset-x-6 h-px bg-gradient-to-r from-transparent via-[#5C93FF]/55 to-transparent"
            />
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-white/10 text-[11px] font-mono-code">
              <LocaleSwap as="span" className="text-[#8FA3C4] truncate">
                {study.screenPreview.caption[locale]}
              </LocaleSwap>
              <span className="text-[#22C58B] shrink-0">
                {study.screenPreview.highlightStatus}
              </span>
            </div>
            <div className="space-y-1.5 text-[11px] font-mono-code tabular-nums">
              {study.screenPreview.rows.map((row, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-3 gap-2 py-1 border-b border-white/5 last:border-none"
                >
                  <span className="text-[#F5F8FD] truncate">{row[0]}</span>
                  <span className="text-[#8FA3C4] truncate">{row[1]}</span>
                  <span className="text-[#7FA6FF] text-right truncate">{row[2]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#C9D8F5]/70 flex items-center justify-between gap-4">
            <div>
              <span className="font-display text-2xl font-medium text-[#0A1530] tabular-nums">
                {study.outcomeMetric.value}
              </span>
              <LocaleSwap>
                <p className="text-xs text-[#5B6B86] mt-0.5">
                  {study.outcomeMetric.label[locale]}
                </p>
              </LocaleSwap>
            </div>
            <span className="text-xs font-mono-code text-[#5B6B86]">
              {study.stack.slice(0, 3).join(' · ')}
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export function WorkShowcase() {
  const { locale } = useLocale();

  return (
    <section
      data-hour="day"
      className="bg-[#F5F8FD] text-[#0A1530] py-20 sm:py-28 lg:py-32 px-5 sm:px-10 lg:px-16"
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12 sm:mb-14">
          <BlueVoiceHeading
            kickerEn="SELECTED WORK BY OUR TEAM"
            kickerJa="チームメンバーによる厳選実績"
            as="h2"
            theme="day"
            jaPrefix="現場の業務に根ざした、"
            jaBlue="実務の成果"
            jaSuffix="。"
            enPrefix="Real business systems built for "
            enBlue="everyday reliability"
            enSuffix="."
            subtitle={{
              ja: '以下はMIRAI Lab設立前にメンバー各々が設計・実装・監査を担当した代表的なプロジェクトです。卸売、製造、医療、小売など堅実な実務システムを中心に掲載しています。',
              en: 'Projects architected, audited, and shipped by our team members prior to founding MIRAI Lab—focused on wholesale, manufacturing, healthcare, and retail operations.',
            }}
          />

          <Link
            href="/work"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#1F55D6] hover:text-[#0A1530] whitespace-nowrap shrink-0 transition-colors group"
          >
            <LocaleSwap as="span">
              {locale === 'ja' ? 'すべての実績を見る' : 'View all case studies'}
            </LocaleSwap>
            <ArrowUpRight
              className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-7">
          {CASE_STUDIES.map((study, idx) => (
            <WorkCard key={study.slug} study={study} index={idx} />
          ))}
        </div>
      </div>
    </section>
  );
}
