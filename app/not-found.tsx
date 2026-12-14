'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SiteHeader } from '@/components/chrome/SiteHeader';
import { HorizonSymbol } from '@/components/brand/HorizonMark';
import { useLocale } from '@/components/providers/LocaleProvider';

export default function NotFound() {
  const { locale } = useLocale();

  return (
    <div className="min-h-screen bg-night-sky text-[#F5F8FD] flex flex-col justify-between relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 noise-overlay"
        aria-hidden="true"
      />
      <SiteHeader />

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 py-32 text-center">
        <HorizonSymbol className="h-9 mb-8" surface="dark" />

        <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#7FA6FF] mb-4">
          404 · 未 / NOT YET COME
        </p>

        <h1
          className={`font-display text-3xl sm:text-5xl font-medium text-[#F5F8FD] max-w-2xl ${
            locale === 'ja' ? 'jp-headline' : 'en-headline'
          }`}
        >
          {locale === 'ja' ? (
            <>
              このページは、まだ
              <span className="font-jp-mincho text-[#5C93FF]">来て</span>
              いません。
            </>
          ) : (
            <>
              This page{' '}
              <em className="italic font-medium text-[#5C93FF]">
                hasn&apos;t arrived
              </em>{' '}
              yet.
            </>
          )}
        </h1>

        <p className="mt-4 text-sm sm:text-base text-[#8FA3C4] max-w-md">
          {locale === 'ja'
            ? '「未来」は「まだ来ていない」と書きます。お探しのURLは移動または削除された可能性があります。'
            : 'Mirai literally means "not yet come." The address you entered may have moved or does not exist.'}
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#2A6BFF] hover:bg-[#1F55D6] text-white text-sm font-medium transition-colors"
          >
            <span>{locale === 'ja' ? 'トップページへ戻る' : 'Return home'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-white/15 hover:border-[#2A6BFF] text-[#F5F8FD] text-sm font-medium transition-colors"
          >
            <span>{locale === 'ja' ? '技術ノートを読む' : 'Read the blog'}</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
