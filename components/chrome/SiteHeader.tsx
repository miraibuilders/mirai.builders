'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Search } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { HorizonSymbol } from '@/components/brand/HorizonMark';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { EASE_ORBITAL, EASE_OUT_EXPO, SPRING_SNAPPY } from '@/lib/motion';

const NAV_LINKS = [
  { href: '/services', num: '01', ja: 'サービス', en: 'Services' },
  { href: '/work', num: '02', ja: '実績', en: 'Work' },
  { href: '/about', num: '03', ja: '私たちについて', en: 'About' },
  { href: '/blog', num: '04', ja: 'ブログ', en: 'Blog' },
  { href: '/contact', num: '05', ja: 'お問い合わせ', en: 'Contact' },
];

export function SiteHeader({
  readingProgress,
}: {
  readingProgress?: number;
}) {
  const pathname = usePathname();
  const { locale, pendingLocale, setLocale, setCommandOpen } = useLocale();
  const activeLocale = pendingLocale ?? locale;
  const [overDay, setOverDay] = useState(false);
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const mobileOpen = openForPath === pathname;
  const setMobileOpen = (open: boolean) => setOpenForPath(open ? pathname : null);

  const handleHealthCheckCta = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (pathname !== '/') return;
    e.preventDefault();
    setMobileOpen(false);
    const hero = document.getElementById('hero-dawn-stage');
    if (!hero) return;
    const top = hero.getBoundingClientRect().top + window.scrollY - 72;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: Math.max(0, top), behavior: prefersReduced ? 'auto' : 'smooth' });
    window.dispatchEvent(new CustomEvent('mirai:highlight-health-check'));
  };

  useEffect(() => {
    const detectSurface = () => {
      const lightSections = document.querySelectorAll<HTMLElement>(
        '[data-hour="day"], [data-hour="dawn"]'
      );
      const probeY = 36;
      let isLight = false;
      lightSections.forEach((sec) => {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom >= probeY) {
          isLight = true;
        }
      });
      setOverDay(isLight);
    };

    detectSurface();
    window.addEventListener('scroll', detectSurface, { passive: true });
    window.addEventListener('resize', detectSurface, { passive: true });
    return () => {
      window.removeEventListener('scroll', detectSurface);
      window.removeEventListener('resize', detectSurface);
    };
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenForPath(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const darkChrome = mobileOpen || !overDay;
  const textClass = darkChrome ? 'text-[#F5F8FD]' : 'text-[#0A1530]';
  const mutedTextClass = darkChrome
    ? 'text-[#8FA3C4] hover:text-[#F5F8FD]'
    : 'text-[#5B6B86] hover:text-[#0A1530]';

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-[70] transition-[background-color,border-color,color,box-shadow] duration-300 ${
          darkChrome
            ? 'bg-[#030916]/88 backdrop-blur-md border-b border-white/10'
            : 'bg-[#F5F8FD]/92 backdrop-blur-md border-b border-[#C9D8F5]'
        }`}
      >
        <div className="mx-auto max-w-[1200px] px-5 sm:px-10 lg:px-16 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            href="/"
            className="group inline-flex items-center transition-opacity"
          >
            <HorizonSymbol
              className="h-7 sm:h-8 transition-transform duration-300 group-hover:scale-110"
              surface={darkChrome ? 'dark' : 'light'}
            />
          </Link>

          {/* Zone 2: 5 concise single-line text nav links with gliding layoutId horizon line */}
          <nav
            aria-label={locale === 'ja' ? 'メインナビゲーション' : 'Main navigation'}
            className="hidden md:flex items-center gap-6 lg:gap-8"
          >
            {NAV_LINKS.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active ? textClass : mutedTextClass
                  }`}
                >
                  <LocaleSwap as="span">{item[locale]}</LocaleSwap>
                  {active ? (
                    <motion.span
                      layoutId="header-nav-horizon"
                      initial={false}
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                      className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#269AD9] shadow-[0_0_8px_rgba(38,154,217,0.65)]"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 bottom-0 h-[1.5px] w-full origin-left scale-x-0 bg-[#269AD9]/75 transition-transform duration-300 ease-out group-hover:scale-x-100"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Spring JA/EN toggle + Primary CTA */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div
              className={`inline-flex items-center p-0.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-300 ${
                darkChrome
                  ? 'border-white/12 bg-white/[0.04]'
                  : 'border-[#C9D8F5] bg-white/75'
              }`}
              role="group"
              aria-label={locale === 'ja' ? '言語切り替え' : 'Language selector'}
            >
              {(['ja', 'en'] as const).map((code) => {
                const isSelected = activeLocale === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLocale(code)}
                    aria-pressed={isSelected}
                    className={`tap-press relative px-2.5 py-1 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? darkChrome
                          ? 'text-[#F5F8FD] font-semibold'
                          : 'text-[#0A1530] font-semibold'
                        : mutedTextClass
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="header-locale-pill"
                        initial={false}
                        transition={SPRING_SNAPPY}
                        aria-hidden="true"
                        className={`absolute inset-0 rounded-md z-0 ${
                          darkChrome
                            ? 'bg-[#2A6BFF]/32 border border-[#269AD9]/60 shadow-[0_0_12px_-3px_rgba(38,154,217,0.65)]'
                            : 'bg-[#C9D8F5]/60 border border-[#2A6BFF]/25'
                        }`}
                      />
                    )}
                    <span className="relative z-10 uppercase">{code}</span>
                  </button>
                );
              })}
            </div>

            <Link
              href="/#health-check"
              onClick={handleHealthCheckCta}
              className="tap-press horizon-shimmer hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2A6BFF] hover:bg-[#1F55D6] text-white text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 group shadow-[0_6px_20px_-8px_rgba(42,107,255,0.75)]"
            >
              <LocaleSwap as="span">
                {locale === 'ja' ? '無料診断' : 'Free check'}
              </LocaleSwap>
              <ArrowRight
                className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-[3px]"
                aria-hidden="true"
              />
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={
                mobileOpen
                  ? locale === 'ja'
                    ? 'メニューを閉じる'
                    : 'Close menu'
                  : locale === 'ja'
                    ? 'メニューを開く'
                    : 'Open menu'
              }
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              className={`tap-press md:hidden inline-flex items-center justify-center w-10 h-10 cursor-pointer transition-colors duration-300 ${
                darkChrome
                  ? 'text-[#F5F8FD] hover:text-[#7FA6FF]'
                  : 'text-[#0A1530] hover:text-[#2A6BFF]'
              }`}
            >
              <span className="relative block h-[14px] w-5" aria-hidden="true">
                <span
                  className={`absolute left-0 top-0 h-[1.5px] w-5 rounded-full bg-current transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    mobileOpen ? 'top-[6px] rotate-45' : 'top-0 rotate-0'
                  }`}
                />
                <span
                  className={`absolute left-0 top-[6px] h-[1.5px] w-5 rounded-full bg-current transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    mobileOpen ? 'opacity-0 scale-x-0' : 'opacity-100 scale-x-100'
                  }`}
                />
                <span
                  className={`absolute left-0 h-[1.5px] w-5 rounded-full bg-current transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    mobileOpen ? 'top-[6px] -rotate-45' : 'top-[12px] rotate-0'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>

        {/* Reading progress hairline */}
        {typeof readingProgress === 'number' && (
          <div className="h-[2px] w-full bg-transparent" aria-hidden="true">
            <motion.div
              className="h-full origin-left bg-gradient-to-r from-[#2A6BFF] via-[#269AD9] to-[#F5F8FD] shadow-[0_0_10px_rgba(38,154,217,0.6)]"
              animate={{ scaleX: Math.max(0.02, Math.min(1, readingProgress)) }}
              transition={{ duration: 0.14, ease: 'easeOut' }}
            />
          </div>
        )}
      </header>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-drawer"
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={locale === 'ja' ? 'モバイルメニュー' : 'Mobile navigation'}
            initial={{ opacity: 0, y: -12, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, filter: 'blur(8px)' }}
            transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
            className="fixed inset-0 z-[60] flex flex-col overflow-hidden bg-[#030916]/96 text-[#F5F8FD] backdrop-blur-xl md:hidden"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-night-dotgrid opacity-45"
            />
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
              className="pointer-events-none absolute inset-x-0 top-16 h-px bg-gradient-to-r from-transparent via-[#269AD9]/70 to-transparent"
            />
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.96, y: 24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 18 }}
              transition={{ duration: 0.5, ease: EASE_ORBITAL }}
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[42vh]"
              style={{
                background:
                  'radial-gradient(ellipse 95% 58% at 50% 105%, rgba(38,154,217,0.28) 0%, rgba(42,107,255,0.14) 38%, transparent 76%)',
              }}
            />

            <div className="h-16 shrink-0" aria-hidden="true" />

            <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto px-5 sm:px-10">
              <nav className="my-auto flex flex-col gap-3 py-8">
                {NAV_LINKS.map((item, idx) => {
                  const active =
                    pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <div key={item.href} className="overflow-hidden">
                      <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        transition={{
                          delay: 0.03 + idx * 0.04,
                          duration: 0.32,
                          ease: EASE_OUT_EXPO,
                        }}
                      >
                        <Link
                          href={item.href}
                          onClick={() => setMobileOpen(false)}
                          className={`tap-press group relative flex min-h-[52px] items-baseline gap-4 py-2 pl-4 font-display text-[clamp(1.75rem,7vw,2.25rem)] font-medium transition-colors ${
                            active ? 'text-[#F5F8FD]' : 'text-[#B4C4DE] hover:text-[#F5F8FD]'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`absolute left-0 top-1/2 -translate-y-1/2 w-[2px] rounded-full transition-all duration-300 ${
                              active
                                ? 'h-7 bg-[#269AD9] shadow-[0_0_10px_rgba(38,154,217,0.85)]'
                                : 'h-0 bg-[#269AD9]/60 group-hover:h-5'
                            }`}
                          />
                          <span className="font-mono-code text-xs text-[#7FA6FF]/85 tabular-nums">
                            {item.num}
                          </span>
                          <LocaleSwap as="span">{item[locale]}</LocaleSwap>
                        </Link>
                      </motion.div>
                    </div>
                  );
                })}
              </nav>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ delay: 0.12, duration: 0.26, ease: EASE_OUT_EXPO }}
                className="mt-auto space-y-3 border-t border-white/12 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5"
              >
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    window.setTimeout(() => setCommandOpen(true), 140);
                  }}
                  className="tap-press inline-flex w-full items-center justify-between gap-3 rounded-xl border border-white/12 bg-white/[0.04] px-4 py-3 text-sm text-[#C6D4EA] transition-colors hover:border-[#2A6BFF]/40"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Search className="w-4 h-4 text-[#7FA6FF]" aria-hidden="true" />
                    <LocaleSwap as="span">{locale === 'ja' ? 'ページ・記事を検索' : 'Search pages & articles'}</LocaleSwap>
                  </span>
                  <kbd className="font-mono-code text-[11px] text-[#8FA3C4] border border-white/15 rounded px-1.5 py-0.5">
                    ⌘K
                  </kbd>
                </button>
                <Link
                  href="/#health-check"
                  onClick={handleHealthCheckCta}
                  className="tap-press horizon-shimmer inline-flex w-full items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#2A6BFF] hover:bg-[#1F55D6] text-white text-sm font-medium shadow-[0_10px_28px_-10px_rgba(42,107,255,0.85)]"
                >
                  <LocaleSwap as="span">
                    {locale === 'ja' ? '無料診断' : 'Free check'}
                  </LocaleSwap>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
