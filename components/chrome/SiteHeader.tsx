'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Menu, Search, X } from 'lucide-react';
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

  const textClass = overDay ? 'text-[#0A1530]' : 'text-[#F5F8FD]';
  const mutedTextClass = overDay
    ? 'text-[#5B6B86] hover:text-[#0A1530]'
    : 'text-[#8FA3C4] hover:text-[#F5F8FD]';

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-[background-color,border-color,color] duration-300 ${
          overDay
            ? 'bg-[#F5F8FD]/92 backdrop-blur-md border-b border-[#C9D8F5]'
            : 'bg-[#030916]/82 backdrop-blur-md border-b border-white/10'
        }`}
      >
        <div className="mx-auto max-w-[1200px] px-5 sm:px-10 lg:px-16 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            href="/"
            className={`group inline-flex items-center gap-2.5 font-display text-[15px] font-medium tracking-[0.14em] uppercase whitespace-nowrap shrink-0 transition-colors ${textClass}`}
          >
            <HorizonSymbol className="w-6 h-3.5 transition-transform duration-300 group-hover:scale-110" />
            <span>MIRAI LAB</span>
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
                overDay
                  ? 'border-[#C9D8F5] bg-white/75'
                  : 'border-white/12 bg-white/[0.04]'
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
                        ? overDay
                          ? 'text-[#0A1530] font-semibold'
                          : 'text-[#F5F8FD] font-semibold'
                        : mutedTextClass
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="header-locale-pill"
                        transition={SPRING_SNAPPY}
                        aria-hidden="true"
                        className={`absolute inset-0 rounded-md z-0 ${
                          overDay
                            ? 'bg-[#C9D8F5]/60 border border-[#2A6BFF]/25'
                            : 'bg-[#2A6BFF]/32 border border-[#269AD9]/60 shadow-[0_0_12px_-3px_rgba(38,154,217,0.65)]'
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
              aria-label={locale === 'ja' ? 'メニューを開く' : 'Open menu'}
              aria-expanded={mobileOpen}
              className={`tap-press md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border cursor-pointer ${
                overDay
                  ? 'border-[#C9D8F5] text-[#0A1530] bg-white/70'
                  : 'border-white/15 text-[#F5F8FD] bg-white/[0.03]'
              }`}
            >
              <AnimatePresence mode="wait" initial={false}>
                {mobileOpen ? (
                  <motion.span
                    key="icon-x"
                    initial={{ rotate: -45, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 45, opacity: 0 }}
                    transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="icon-menu"
                    initial={{ rotate: 45, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -45, opacity: 0 }}
                    transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  >
                    <Menu className="w-5 h-5" aria-hidden="true" />
                  </motion.span>
                )}
              </AnimatePresence>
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

      {/* Futuristic Full-screen Night Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={locale === 'ja' ? 'モバイルメニュー' : 'Mobile navigation'}
            initial={{ opacity: 0, y: -18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
            className="fixed inset-0 z-[60] bg-[#030916] text-[#F5F8FD] flex flex-col justify-between p-6 overflow-hidden will-change-transform"
          >
            {/* Ambient subtle dotgrid & orbital bottom first-light glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-night-dotgrid opacity-55"
            />
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: EASE_ORBITAL }}
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[42vh]"
              style={{
                background:
                  'radial-gradient(ellipse 95% 58% at 50% 105%, rgba(38,154,217,0.28) 0%, rgba(42,107,255,0.14) 38%, transparent 76%)',
              }}
            />

            {/* Top horizon draw-in hairline */}
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              exit={{ scaleX: 0 }}
              transition={{ duration: 0.48, ease: EASE_ORBITAL }}
              style={{
                transformOrigin: 'left center',
                background:
                  'linear-gradient(90deg, #2A6BFF 0%, #269AD9 58%, #F5F8FD 100%)',
              }}
              className="pointer-events-none absolute top-0 inset-x-0 h-[2px]"
            />

            <div className="relative z-10 flex items-center justify-between">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-2.5 font-display text-sm font-medium tracking-[0.14em] uppercase"
              >
                <HorizonSymbol className="w-6 h-3.5" />
                <span>MIRAI LAB</span>
              </Link>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    window.setTimeout(() => setCommandOpen(true), 140);
                  }}
                  aria-label={locale === 'ja' ? 'サイト内検索' : 'Search site'}
                  className="tap-press inline-flex items-center justify-center w-11 h-11 rounded-lg border border-white/15 bg-white/[0.04] text-[#7FA6FF] cursor-pointer"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label={locale === 'ja' ? 'メニューを閉じる' : 'Close menu'}
                  className="tap-press inline-flex items-center justify-center w-11 h-11 rounded-lg border border-white/15 bg-white/[0.04] text-[#F5F8FD] cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <nav className="relative z-10 flex flex-col gap-3 my-auto">
              {NAV_LINKS.map((item, idx) => {
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <div key={item.href} className="overflow-hidden">
                    <motion.div
                      initial={{ opacity: 0, y: 26 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      transition={{
                        delay: 0.04 + idx * 0.045,
                        duration: 0.36,
                        ease: EASE_OUT_EXPO,
                      }}
                    >
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`tap-press group relative flex items-baseline gap-4 py-2 pl-4 font-display text-[1.85rem] font-medium transition-colors ${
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
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ delay: 0.16, duration: 0.3, ease: EASE_OUT_EXPO }}
              className="relative z-10 pt-5 border-t border-white/12 flex items-center justify-between gap-4"
            >
              <div className="inline-flex items-center p-1 rounded-xl border border-white/12 bg-white/[0.04]">
                {(
                  [
                    { code: 'ja', label: '日本語' },
                    { code: 'en', label: 'English' },
                  ] as const
                ).map((opt) => {
                  const selected = activeLocale === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => setLocale(opt.code)}
                      aria-pressed={selected}
                      className={`tap-press relative px-3.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                        selected ? 'text-white' : 'text-[#8FA3C4]'
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="mobile-drawer-locale-pill"
                          transition={SPRING_SNAPPY}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-lg bg-[#2A6BFF]/35 border border-[#269AD9]/55 z-0"
                        />
                      )}
                      <span className="relative z-10">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <Link
                href="/#health-check"
                onClick={() => setMobileOpen(false)}
                className="tap-press horizon-shimmer inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#2A6BFF] hover:bg-[#1F55D6] text-white text-sm font-medium shadow-[0_10px_28px_-10px_rgba(42,107,255,0.85)]"
              >
                <LocaleSwap as="span">
                  {locale === 'ja' ? '無料診断' : 'Free check'}
                </LocaleSwap>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
