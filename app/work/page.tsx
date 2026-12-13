'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SiteHeader } from '@/components/chrome/SiteHeader';
import { SiteFooter } from '@/components/chrome/SiteFooter';
import { PageMasthead } from '@/components/sections/PageMasthead';
import { WorkCard } from '@/components/sections/WorkShowcase';
import { useLocale } from '@/components/providers/LocaleProvider';
import { CASE_STUDIES } from '@/lib/content/work';
import type { ServiceLine } from '@/lib/i18n/types';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '@/lib/motion';

const FILTERS: { id: 'all' | ServiceLine; ja: string; en: string }[] = [
  { id: 'all', ja: 'すべて', en: 'All work' },
  { id: 'engineering', ja: 'システム刷新', en: 'Engineering' },
  { id: 'security', ja: 'セキュリティ', en: 'Security' },
  { id: 'ai-web', ja: 'AI・Web', en: 'AI & Web' },
];

export default function WorkIndexPage() {
  const { locale } = useLocale();
  const [filter, setFilter] = useState<'all' | ServiceLine>('all');

  const visible =
    filter === 'all'
      ? CASE_STUDIES
      : CASE_STUDIES.filter((c) => c.serviceLine === filter);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main>
        <PageMasthead
          kickerEn="SELECTED WORK BY OUR TEAM"
          kickerJa="チームメンバーによる厳選実績"
          jaPrefix="現場の業務を支える、"
          jaBlue="堅実な改善"
          jaSuffix="の事例。"
          enPrefix="Selected systems built and secured "
          enBlue="by our team"
          enSuffix="."
          subtitle={{
            ja: 'MIRAI Lab創業以前にメンバーが設計・改修・監査を担った実務プロジェクトから、日本の中小企業に近い課題を選定して掲載しています。',
            en: 'Representative projects designed, migrated, and audited by our team members prior to launching MIRAI Lab—focused on practical SMB operations.',
          }}
        >
          <div
            role="group"
            aria-label={locale === 'ja' ? '領域で絞り込む' : 'Filter by discipline'}
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/[0.06] border border-white/10"
          >
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  aria-pressed={active}
                  className={`tap-press relative px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'text-white'
                      : 'text-[#8FA3C4] hover:text-[#F5F8FD]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="work-filter-pill"
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-[#2A6BFF] z-0"
                    />
                  )}
                  <span className="relative z-10">{f[locale]}</span>
                </button>
              );
            })}
          </div>
        </PageMasthead>

        <section
          data-hour="day"
          className="bg-[#F5F8FD] text-[#0A1530] py-20 sm:py-28 lg:py-32 px-5 sm:px-10 lg:px-16"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={filter}
              initial={{ opacity: 0, y: 12, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.99 }}
              transition={{ duration: 0.26, ease: EASE_OUT_EXPO }}
              className="mx-auto max-w-[1200px] grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-7 will-change-transform"
            >
              {visible.map((study, idx) => (
                <WorkCard key={study.slug} study={study} index={idx} immediate />
              ))}
            </motion.div>
          </AnimatePresence>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
