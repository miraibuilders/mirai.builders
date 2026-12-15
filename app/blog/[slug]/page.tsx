'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { SiteHeader } from '@/components/chrome/SiteHeader';
import { SiteFooter } from '@/components/chrome/SiteFooter';
import { PageMasthead } from '@/components/sections/PageMasthead';
import { ArticleCard } from '@/components/sections/BlogPreview';
import { useLocale } from '@/components/providers/LocaleProvider';
import { getArticleSync, listArticlesSync } from '@/lib/content/blog';
import { TEAM_MEMBERS } from '@/lib/config/team';

export default function BlogArticlePage() {
  const params = useParams<{ slug: string }>();
  const { locale } = useLocale();
  const articleRef = useRef<HTMLElement>(null);
  const [readingProgress, setReadingProgress] = useState(0);

  const all = listArticlesSync('all');
  const article = getArticleSync(params?.slug ?? '') ?? all[0];
  const author =
    TEAM_MEMBERS.find((m) => m.id === article.authorId) ?? TEAM_MEMBERS[0];
  const related = all.filter((a) => a.slug !== article.slug).slice(0, 2);

  useEffect(() => {
    const updateProgress = () => {
      const el = articleRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight * 0.55);
      const passed = Math.max(0, -rect.top + window.innerHeight * 0.25);
      setReadingProgress(Math.min(1, Math.max(0, passed / total)));
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [article.slug]);

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader readingProgress={readingProgress} />
      <main>
        <PageMasthead
          kickerEn={`JOURNAL · ${article.serviceLine.toUpperCase()}`}
          kickerJa={`技術ノート · ${article.publishedAt}`}
          jaPrefix=""
          jaBlue={article.bluePhrase.ja}
          jaSuffix={` — ${article.title.ja}`}
          enPrefix=""
          enBlue={article.bluePhrase.en}
          enSuffix={` — ${article.title.en}`}
          subtitle={article.excerpt}
        >
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#8FA3C4]">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 text-[#7FA6FF] hover:text-[#F5F8FD] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{locale === 'ja' ? '技術ノート一覧へ' : 'All field notes'}</span>
            </Link>
            <span aria-hidden="true">·</span>
            <span>
              {author.name[locale]}（{author.city[locale]}）
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-code tabular-nums">
              {locale === 'ja'
                ? `読了目安 約${article.readMinutes}分`
                : `${article.readMinutes} min read`}
            </span>
          </div>
        </PageMasthead>

        {/* Day 680px Reading Column */}
        <article
          ref={articleRef}
          data-hour="day"
          className="bg-[#F5F8FD] text-[#0A1530] py-20 sm:py-28 px-5 sm:px-10 lg:px-16"
        >
          <div className="mx-auto max-w-[680px] space-y-12">
            {article.sections.map((sec, idx) => (
              <section key={idx} className="space-y-5">
                <h2
                  className={`font-display text-2xl sm:text-[1.75rem] font-medium text-[#0A1530] ${
                    locale === 'ja' ? 'jp-headline' : 'en-headline'
                  }`}
                >
                  {sec.heading[locale]}
                </h2>

                {sec.paragraphs.map((p, pIdx) => (
                  <p
                    key={pIdx}
                    className={`text-base sm:text-[1.0625rem] text-[#0A1530]/90 ${
                      locale === 'ja' ? 'jp-prose' : 'en-prose'
                    }`}
                  >
                    {p[locale]}
                  </p>
                ))}

                {sec.codeArtifact && (
                  <div className="my-6 rounded-2xl bg-[#030916] text-[#F5F8FD] border border-white/10 overflow-hidden">
                    <div className="flex flex-col gap-1 px-4 py-2.5 border-b border-white/10 bg-[#071430] text-xs font-mono-code sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-[#7FA6FF]">{sec.codeArtifact.filename}</span>
                      <span className="text-[#8FA3C4]">
                        {sec.codeArtifact.caption[locale]}
                      </span>
                    </div>
                    <div className="relative">
                      <div className="overflow-x-auto overscroll-x-contain [webkit-overflow-scrolling:touch]">
                        <pre className="min-w-max p-4 sm:p-5 text-xs sm:text-[13px] font-mono-code leading-relaxed text-[#F5F8FD]">
                          <code>{sec.codeArtifact.code}</code>
                        </pre>
                      </div>
                      <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#030916] to-transparent sm:hidden" aria-hidden="true" />
                    </div>
                  </div>
                )}
              </section>
            ))}

            {/* Related Articles */}
            {related.length > 0 && (
              <div className="pt-14 border-t border-[#C9D8F5]">
                <h2 className="font-display text-xl font-medium text-[#0A1530] mb-6">
                  {locale === 'ja' ? '関連する技術ノート' : 'Related field notes'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {related.map((item) => (
                    <ArticleCard key={item.slug} article={item} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
