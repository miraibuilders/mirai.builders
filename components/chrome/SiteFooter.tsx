'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { HorizonSymbol } from '@/components/brand/HorizonMark';
import { HorizonShaderCanvas } from '@/components/brand/HorizonShaderCanvas';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { RESPONSE_COMMITMENT } from '@/lib/config/team';
import { getTokyoTimeInfo, type TokyoTimeInfo } from '@/lib/sun-time';

export function SiteFooter({
  hideDawnCta = false,
}: {
  hideDawnCta?: boolean;
}) {
  const { locale, setCommandOpen } = useLocale();
  const [tokyoInfo, setTokyoInfo] = useState<TokyoTimeInfo | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setTokyoInfo(getTokyoTimeInfo(new Date())), 0);
    const timer = window.setInterval(() => {
      setTokyoInfo(getTokyoTimeInfo(new Date()));
    }, 30_000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(timer);
    };
  }, []);

  return (
    <footer className="relative overflow-hidden">
      {/* Dawn CTA Band: WebGL Atmospheric Field Rising Out of Paper */}
      {!hideDawnCta && (
        <section
          data-hour="dawn"
          className="relative bg-dawn-band pt-24 pb-20 sm:pt-32 sm:pb-24 px-5 sm:px-10 lg:px-16 overflow-hidden"
        >
          <HorizonShaderCanvas variant="dawn" />
          <div
            className="pointer-events-none absolute inset-0 noise-overlay"
            aria-hidden="true"
          />
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 mx-auto max-w-[1200px] flex flex-col lg:flex-row lg:items-end justify-between gap-10"
          >
            <div className="max-w-2xl">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#0A1530]/80 mb-4">
                FIRST LIGHT /{' '}
                <LocaleSwap as="span">
                  {locale === 'ja' ? '次の一歩' : 'NEXT STEP'}
                </LocaleSwap>
              </p>
              <LocaleSwap>
                <h2
                  className={`font-display text-3xl sm:text-5xl font-medium text-[#0A1530] ${
                    locale === 'ja' ? 'jp-headline' : 'en-headline'
                  }`}
                >
                  {locale === 'ja' ? (
                    <>
                      まずは自社のWebサイトを、
                      <span className="font-jp-mincho text-[#071430] underline decoration-[#071430]/35 underline-offset-8">
                        静かに点検
                      </span>
                      しませんか。
                    </>
                  ) : (
                    <>
                      Start with a calm, honest look at{' '}
                      <em className="italic text-[#071430] underline decoration-[#071430]/35 underline-offset-8">
                        what runs today
                      </em>
                      .
                    </>
                  )}
                </h2>
                <p
                  className={`mt-5 text-base text-[#0A1530]/85 max-w-xl ${
                    locale === 'ja' ? 'jp-prose' : 'en-prose'
                  }`}
                >
                  {locale === 'ja'
                    ? '営業電話や強引な売り込みは行いません。無料診断では公開範囲の安全性・速度・構造を非侵入型で確認し、日本語の所見をお送りします。'
                    : 'No sales pressure. Our passive website health check inspects TLS, exposed paths, CMS version, and mobile speed—and delivers a clear report by email.'}
                </p>
              </LocaleSwap>
            </div>

            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <Link
                href="/#health-check"
                onClick={(e) => {
                  if (window.location.pathname !== '/') return;
                  e.preventDefault();
                  const hero = document.getElementById('hero-dawn-stage');
                  if (!hero) return;
                  const top = hero.getBoundingClientRect().top + window.scrollY - 72;
                  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                  window.scrollTo({ top: Math.max(0, top), behavior: prefersReduced ? 'auto' : 'smooth' });
                  window.dispatchEvent(new CustomEvent('mirai:highlight-health-check'));
                }}
                className="horizon-shimmer inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#030916] hover:bg-[#071430] text-[#F5F8FD] text-sm font-medium whitespace-nowrap transition-colors shadow-lg group"
              >
                <LocaleSwap as="span">
                  {locale === 'ja' ? '無料Webサイト診断を依頼' : 'Request free health check'}
                </LocaleSwap>
                <ArrowRight
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-[3px]"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg bg-white/90 hover:bg-white text-[#0A1530] text-sm font-medium whitespace-nowrap transition-colors shadow-sm"
              >
                <LocaleSwap as="span">
                  {locale === 'ja' ? '日本語で相談する' : 'Contact our team'}
                </LocaleSwap>
              </Link>
            </div>
          </motion.div>
        </section>
      )}

      {/* Footer Edge: Night-950 with live Tokyo time & sunrise */}
      <div className="relative bg-[#030916] text-[#F5F8FD] border-t border-[#269AD9]/40">
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 -translate-y-1/2 w-40 h-[2px]"
          style={{
            left: 'var(--sun-x, 50%)',
            background:
              'linear-gradient(90deg, transparent 0%, #269AD9 30%, #F5F8FD 50%, #269AD9 70%, transparent 100%)',
          }}
          aria-hidden="true"
        />

        <div className="mx-auto max-w-[1200px] px-5 sm:px-10 lg:px-16 py-16">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
            <div className="md:col-span-5">
              <Link
                href="/"
                className="inline-flex items-center"
              >
                <HorizonSymbol className="h-6" surface="dark" />
              </Link>
              <LocaleSwap>
                <p
                  className={`mt-4 text-sm text-[#8FA3C4] max-w-sm ${
                    locale === 'ja' ? 'jp-prose' : 'en-prose'
                  }`}
                >
                  {locale === 'ja'
                    ? '日本の中小企業のためのエンジニアリング・セキュリティ・AI/Web開発パートナー。顔の見える少人数チームが設計から保守まで一貫して担当します。'
                    : 'Small, candid engineering, security, and AI/Web partner for Japanese SMBs—handled directly by senior engineers from design to ongoing care.'}
                </p>
              </LocaleSwap>

              {/* Live Tokyo Time & Next Sunrise */}
              <div className="mt-6 pt-5 border-t border-white/10 text-xs text-[#8FA3C4] space-y-1.5 font-mono-code">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="text-[#F5F8FD]">
                    TOKYO: {tokyoInfo ? tokyoInfo.timeString : '--:-- JST'}
                  </span>
                  <span aria-hidden="true" className="text-white/25">
                    ·
                  </span>
                  <LocaleSwap as="span">
                    {locale === 'ja' ? '次の日の出' : 'Next sunrise'}:{' '}
                    {tokyoInfo ? tokyoInfo.nextSunriseString : '--:-- JST'}
                  </LocaleSwap>
                </div>
                <LocaleSwap>
                  <p className="font-body text-xs text-[#7FA6FF]">
                    {RESPONSE_COMMITMENT[locale]}
                  </p>
                </LocaleSwap>
              </div>
            </div>

            <div className="md:col-span-3">
              <LocaleSwap>
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#7FA6FF] mb-4">
                  {locale === 'ja' ? '案内' : 'Navigation'}
                </p>
              </LocaleSwap>
              <LocaleSwap>
                <ul className="space-y-2.5 text-sm text-[#8FA3C4]">
                  <li>
                    <Link href="/services" className="hover:text-[#F5F8FD] transition-colors">
                      {locale === 'ja' ? 'サービス一覧' : 'Services'}
                    </Link>
                  </li>
                  <li>
                    <Link href="/work" className="hover:text-[#F5F8FD] transition-colors">
                      {locale === 'ja' ? '実績紹介' : 'Selected work'}
                    </Link>
                  </li>
                  <li>
                    <Link href="/about" className="hover:text-[#F5F8FD] transition-colors">
                      {locale === 'ja' ? '私たちについて' : 'About us'}
                    </Link>
                  </li>
                  <li>
                    <Link href="/blog" className="hover:text-[#F5F8FD] transition-colors">
                      {locale === 'ja' ? '技術ノート' : 'Blog'}
                    </Link>
                  </li>
                  <li>
                    <Link href="/contact" className="hover:text-[#F5F8FD] transition-colors">
                      {locale === 'ja' ? 'お問い合わせ' : 'Contact'}
                    </Link>
                  </li>
                </ul>
              </LocaleSwap>
            </div>

            <div className="md:col-span-4 flex flex-col justify-between">
              <div>
                <LocaleSwap>
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#7FA6FF] mb-4">
                    {locale === 'ja' ? 'クイック検索 & 法務' : 'Quick actions & Legal'}
                  </p>
                </LocaleSwap>
                <button
                  type="button"
                  onClick={() => setCommandOpen(true)}
                  className="inline-flex items-center gap-3 px-4 py-2.5 rounded-lg border border-white/15 bg-white/[0.03] hover:border-[#2A6BFF] text-sm text-[#F5F8FD] transition-colors cursor-pointer"
                >
                  <Search className="w-4 h-4 text-[#7FA6FF]" aria-hidden="true" />
                  <LocaleSwap as="span">
                    {locale === 'ja' ? 'ページ・記事を検索' : 'Search pages & articles'}
                  </LocaleSwap>
                  <kbd className="font-mono-code text-[11px] text-[#8FA3C4] border border-white/15 rounded px-1.5 py-0.5">
                    ⌘K
                  </kbd>
                </button>
              </div>

              <LocaleSwap>
                <div className="mt-8 flex flex-wrap items-center gap-5 text-xs text-[#8FA3C4]">
                  <Link href="/privacy" className="hover:text-[#F5F8FD] transition-colors">
                    {locale === 'ja' ? 'プライバシーポリシー' : 'Privacy Policy'}
                  </Link>
                  <Link href="/terms" className="hover:text-[#F5F8FD] transition-colors">
                    {locale === 'ja' ? '利用規約' : 'Terms of Use'}
                  </Link>
                  <Link href="/login" className="hover:text-[#7FA6FF] text-[#8FA3C4]/80 transition-colors">
                    {locale === 'ja' ? '管理画面' : 'Admin Console'}
                  </Link>
                </div>
              </LocaleSwap>
            </div>
          </div>

          <LocaleSwap>
            <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#8FA3C4]">
              <p>© 2026 MIRAI Lab. {locale === 'ja' ? '今のシステムを、未来へ。' : "Today's systems, ready for what comes next."}</p>
              <p>
                {locale === 'ja'
                  ? '誠実な設計と段階刷新で、長く使える業務基盤を。'
                  : 'Architectural dawn engineering · Built for long-term clarity.'}
              </p>
            </div>
          </LocaleSwap>
        </div>
      </div>
    </footer>
  );
}
