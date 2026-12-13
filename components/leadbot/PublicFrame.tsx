'use client';

import React from 'react';
import Link from 'next/link';
import { HorizonSymbol } from '@/components/brand/HorizonMark';
import { useLocale } from '@/components/providers/LocaleProvider';

export function PublicFrame({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const { locale, setLocale } = useLocale();

  return (
    <div className="min-h-screen bg-[#F5F8FD] text-[#0A1530] flex flex-col">
      <header className="h-16 bg-[#040C1E] text-white border-b border-white/10 px-4 sm:px-8 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <HorizonSymbol className="w-6 h-3.5 shrink-0" />
          <span className="font-display text-sm font-semibold tracking-[0.14em] uppercase">
            MIRAI Lab
          </span>
        </Link>

        <div className="flex items-center gap-3">
          <div className="inline-flex rounded-lg border border-white/15 bg-white/5 p-0.5 text-[11px]">
            {(['ja', 'en'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLocale(lang)}
                className={`px-2.5 py-1 rounded-md font-semibold uppercase cursor-pointer ${
                  locale === lang ? 'bg-[#2A6BFF] text-white' : 'text-[#A5B7D4] hover:text-white'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
          <Link
            href="/privacy/leadbot"
            className="text-xs text-[#A5B7D4] hover:text-white transition-colors"
          >
            {locale === 'ja' ? 'プライバシー情報' : 'Privacy'}
          </Link>
        </div>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-2xl border border-[#D4E0F5] bg-white p-6 sm:p-8 shadow-[0_8px_30px_-14px_rgba(3,9,22,0.12)] space-y-6">
          <div className="space-y-1.5 border-b border-[#E5EEFB] pb-4">
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#0A1530]">
              {title}
            </h1>
            {subtitle && <p className="text-sm text-[#5B6B86] leading-relaxed">{subtitle}</p>}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
