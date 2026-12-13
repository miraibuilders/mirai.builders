'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SiteHeader } from '@/components/chrome/SiteHeader';
import { SiteFooter } from '@/components/chrome/SiteFooter';
import { PageMasthead } from '@/components/sections/PageMasthead';
import { ArticleCard } from '@/components/sections/BlogPreview';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { useLocale } from '@/components/providers/LocaleProvider';
import { listArticlesSync } from '@/lib/content/blog';
import type { ServiceLine } from '@/lib/i18n/types';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '@/lib/motion';

const BLOG_FILTERS: { id: 'all' | ServiceLine; ja: string; en: string }[] = [
  { id: 'all', ja: 'すべて', en: 'All notes' },
  { id: 'engineering', ja: 'システム刷新', en: 'Engineering' },
  { id: 'security', ja: 'セキュリティ', en: 'Security' },
  { id: 'ai-web', ja: 'AI・Web', en: 'AI & Web' },
];

export default function BlogIndexPage() {
  const { locale } = useLocale();
  const [filter, setFilter] = useState<'all' | ServiceLine>('all');
  const allArticles = listArticlesSync('all');
  const featured = allArticles.find((a) => a.featured) ?? allArticles[0];
  const filtered = listArticlesSync(filter);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main>
        <PageMasthead
          kickerEn="ENGINEERING JOURNAL"
          kickerJa="技術ノート・知見"
          jaPrefix="現場で役立つ、"
          jaBlue="実務の記録"
          jaSuffix="。"
          enPrefix="Field notes on keeping SMB systems "
          enBlue="calm and secure"
          enSuffix="."
          subtitle={{
            ja: '既存システムの刷新手順、取引先監査に備えるセキュリティ点検、社内規定に基づくAI設計など、日々の実装から得た実務ノートを公開しています。',
            en: 'Practical guides from our engineering, security, and AI work—written without hype for teams running real production systems.',
          }}
        >
          {/* Featured Post inside Night Masthead */}
          {featured && (
            <Link
              href={`/blog/${featured.slug}`}
              className="tap-press group block rounded-2xl satin-panel p-6 sm:p-8 mb-8 transition-colors"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#7FA6FF] mb-2">
                <span className="uppercase tracking-[0.14em] font-medium">
                  {locale === 'ja' ? '注目記事' : 'FEATURED NOTE'}
                </span>
                <span aria-hidden="true">·</span>
                <time dateTime={featured.publishedAt} className="font-mono-code">
                  {featured.publishedAt}
                </time>
                <span aria-hidden="true">·</span>
                <span className="font-mono-code">
                  {locale === 'ja'
                    ? `約${featured.readMinutes}分`
                    : `${featured.readMinutes} min read`}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <LocaleSwap>
                  <h2 className="font-display text-xl sm:text-2xl font-medium text-[#F5F8FD] group-hover:text-[#7FA6FF] transition-colors">
                    {featured.title[locale]}
                  </h2>
                  <p className="mt-2 text-sm text-[#8FA3C4] max-w-2xl">
                    {featured.excerpt[locale]}
                  </p>
                </LocaleSwap>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7FA6FF] shrink-0">
                  <span>{locale === 'ja' ? '読む' : 'Read note'}</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-[3px]"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </Link>
          )}

          {/* Interactive Service-line Filter Controls */}
          <div
            role="group"
            aria-label={locale === 'ja' ? '記事カテゴリ' : 'Filter articles by service line'}
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/[0.06] border border-white/10"
          >
            {BLOG_FILTERS.map((f) => {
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
                      layoutId="blog-filter-pill"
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
              className="mx-auto max-w-[1200px] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7 will-change-transform"
            >
              {filtered.map((article, idx) => (
                <ArticleCard key={article.slug} article={article} index={idx} immediate />
              ))}
            </motion.div>
          </AnimatePresence>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
