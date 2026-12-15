'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { HOME_FAQS } from '@/lib/content/faq';
import { SITE_CONFIG } from '@/lib/config/site';

const CapabilitiesBento = dynamic(
  () => import('@/components/sections/CapabilitiesBento').then((m) => m.CapabilitiesBento),
  { ssr: false },
);
const MigrationWipe = dynamic(
  () => import('@/components/sections/MigrationWipe').then((m) => m.MigrationWipe),
  { ssr: false },
);
const FilamentMethod = dynamic(
  () => import('@/components/sections/FilamentMethod').then((m) => m.FilamentMethod),
  { ssr: false },
);
const WorkShowcase = dynamic(
  () => import('@/components/sections/WorkShowcase').then((m) => m.WorkShowcase),
  { ssr: false },
);
const TeamRoster = dynamic(
  () => import('@/components/sections/TeamRoster').then((m) => m.TeamRoster),
  { ssr: false },
);
const BlogPreview = dynamic(
  () => import('@/components/sections/BlogPreview').then((m) => m.BlogPreview),
  { ssr: false },
);
const FaqAccordion = dynamic(
  () => import('@/components/sections/FaqAccordion').then((m) => m.FaqAccordion),
  { ssr: false },
);

function HomeSeoSnapshot() {
  return (
    <section className="sr-only">
      <h2>{SITE_CONFIG.name} サービスと実績</h2>
      <p>
        老朽化した基幹システムの段階刷新、脆弱性診断と改修、実務に定着する日本語AIの実装を、日本語で伴走する少人数チームが提供します。
      </p>
      <nav aria-label="サービスと実績">
        <Link href="/services">サービス一覧</Link>
        <Link href="/work">実績紹介</Link>
        <Link href="/about">私たちについて</Link>
        <Link href="/blog">技術ノート</Link>
        <Link href="/contact">お問い合わせ</Link>
      </nav>
      <h3>よくあるご質問</h3>
      {HOME_FAQS.map((item) => (
        <article key={item.id}>
          <h4>{item.question.ja}</h4>
          <p>{item.answer.ja}</p>
        </article>
      ))}
    </section>
  );
}

export function LazyHomeSections() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setMounted(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} style={{ minHeight: mounted ? undefined : 7000 }}>
      {mounted ? (
        <>
          <CapabilitiesBento />
          <MigrationWipe />
          <FilamentMethod />
          <WorkShowcase />
          <TeamRoster />
          <BlogPreview />
          <FaqAccordion />
        </>
      ) : (
        <HomeSeoSnapshot />
      )}
    </div>
  );
}
