'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';

const SiteFooter = dynamic(
  () => import('@/components/chrome/SiteFooter').then((m) => m.SiteFooter),
  { ssr: false },
);

export function LazySiteFooter() {
  const ref = useRef<HTMLElement | null>(null);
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
      { rootMargin: '300px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <footer ref={ref} className={mounted ? undefined : 'sr-only'}>
      {mounted ? (
        <SiteFooter />
      ) : (
        <nav aria-label="フッターナビゲーション">
          <Link href="/services">サービス一覧</Link>
          <Link href="/work">実績紹介</Link>
          <Link href="/about">私たちについて</Link>
          <Link href="/blog">技術ノート</Link>
          <Link href="/contact">お問い合わせ</Link>
          <Link href="/privacy">プライバシーポリシー</Link>
          <Link href="/terms">利用規約</Link>
          <Link href="/login">管理画面</Link>
        </nav>
      )}
    </footer>
  );
}
