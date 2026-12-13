'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { BlueVoiceHeading } from '@/components/brand/BlueVoiceHeading';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { listArticlesSync, type BlogArticle } from '@/lib/content/blog';

export function ArticleCard({
  article,
  index = 0,
  immediate = false,
}: {
  article: BlogArticle;
  index?: number;
  immediate?: boolean;
}) {
  const { locale } = useLocale();
  const serviceLabel =
    article.serviceLine === 'engineering'
      ? { ja: 'システム刷新', en: 'Engineering' }
      : article.serviceLine === 'security'
        ? { ja: 'セキュリティ', en: 'Security' }
        : { ja: 'AI・Web', en: 'AI & Web' };

  return (
    <motion.div
      initial={immediate ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: 0.45,
        delay: (index % 3) * 0.06,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="h-full"
    >
      <Link
        href={`/blog/${article.slug}`}
        className="group h-full rounded-2xl paper-card p-6 sm:p-7 flex flex-col justify-between"
      >
        <div>
          <LocaleSwap>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B6B86] mb-3">
              <span className="font-medium text-[#1F55D6]">{serviceLabel[locale]}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={article.publishedAt} className="font-mono-code tabular-nums">
                {article.publishedAt}
              </time>
              <span aria-hidden="true">·</span>
              <span className="font-mono-code tabular-nums">
                {locale === 'ja'
                  ? `約${article.readMinutes}分`
                  : `${article.readMinutes} min read`}
              </span>
            </div>

            <div className="flex items-start justify-between gap-3">
              <h3
                className={`font-display text-lg sm:text-xl font-medium text-[#0A1530] group-hover:text-[#1F55D6] transition-colors ${
                  locale === 'ja' ? 'jp-headline' : 'en-headline'
                }`}
              >
                {article.title[locale]}
              </h3>
              <ArrowUpRight
                className="w-4 h-4 text-[#5B6B86] group-hover:text-[#1F55D6] shrink-0 mt-1 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </div>

            <p
              className={`mt-3 text-sm text-[#5B6B86] ${
                locale === 'ja' ? 'jp-prose' : 'en-prose'
              }`}
            >
              {article.excerpt[locale]}
            </p>
          </LocaleSwap>
        </div>

        <div className="mt-6 pt-4 border-t border-[#C9D8F5]/70 flex items-center justify-between text-xs font-medium text-[#1F55D6]">
          <LocaleSwap as="span">{locale === 'ja' ? '記事を読む' : 'Read note'}</LocaleSwap>
          <ArrowRight
            className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </div>
      </Link>
    </motion.div>
  );
}

export function BlogPreview() {
  const { locale } = useLocale();
  const articles = listArticlesSync('all').slice(0, 3);

  return (
    <section
      data-hour="day"
      className="bg-[#F5F8FD] text-[#0A1530] py-20 sm:py-28 lg:py-32 px-5 sm:px-10 lg:px-16 border-t border-[#C9D8F5]"
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12 sm:mb-14">
          <BlueVoiceHeading
            kickerEn="FIELD NOTES"
            kickerJa="技術ノート"
            as="h2"
            theme="day"
            jaPrefix="現場の判断に使える、"
            jaBlue="実務の記録"
            jaSuffix="。"
            enPrefix="Practical notes written from "
            enBlue="real builds"
            enSuffix="."
          />
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#1F55D6] hover:text-[#0A1530] whitespace-nowrap shrink-0 transition-colors group"
          >
            <LocaleSwap as="span">
              {locale === 'ja' ? '記事一覧を見る' : 'All articles'}
            </LocaleSwap>
            <ArrowUpRight
              className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7">
          {articles.map((article, idx) => (
            <ArticleCard key={article.slug} article={article} index={idx} />
          ))}
        </div>
      </div>
    </section>
  );
}
