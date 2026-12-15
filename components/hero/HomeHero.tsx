'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { ArrowDown } from 'lucide-react';
import { useLocale, usePerformanceProfile } from '@/components/providers/LocaleProvider';
import { HealthCheckComposer } from '@/components/hero/HealthCheckComposer';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { OrbitalDawnFallback } from '@/components/hero/OrbitalDawnFallback';

const OrbitalDawnCanvas = dynamic(
  () => import('@/components/hero/OrbitalDawnCanvas').then((m) => m.OrbitalDawnCanvas),
  { ssr: false },
);

export function HomeHero() {
  const { locale, setCommandOpen } = useLocale();
  const perf = usePerformanceProfile();
  const canvasEligible = perf.enableHeroWebGL && perf.cityLightCount > 0;
  const [deferredReady, setDeferredReady] = useState(false);

  useEffect(() => {
    if (!canvasEligible) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    let timeoutId: number | null = null;
    let idleId: number | null = null;
    const enable = () => setDeferredReady(true);
    if (typeof w.requestIdleCallback === 'function') {
      idleId = w.requestIdleCallback(enable, { timeout: 1200 });
    } else {
      timeoutId = window.setTimeout(enable, 700);
    }
    return () => {
      if (idleId !== null && typeof w.cancelIdleCallback === 'function') w.cancelIdleCallback(idleId);
      if (timeoutId !== null) window.clearTimeout(timeoutId);
    };
  }, [canvasEligible]);

  const showCanvas = canvasEligible && deferredReady;

  const scrollToNextSection = () => {
    const hero = document.getElementById('hero-dawn-stage');
    const next = hero?.nextElementSibling as HTMLElement | null;
    if (next) {
      next.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="hero-dawn-stage"
      data-hour="night"
      className="relative min-h-[100svh] w-full overflow-hidden bg-[#030916] text-[#F5F8FD] flex flex-col justify-between pt-24 pb-8 sm:pt-28 sm:pb-12 lg:pb-14 px-5 sm:px-10 lg:px-16"
    >
      {/* Adaptive curved dawn horizon shader (with instant pure-CSS orbital limb fallback) */}
      <OrbitalDawnFallback />
      {showCanvas ? <OrbitalDawnCanvas /> : null}
      <div className="pointer-events-none absolute inset-0 noise-overlay" aria-hidden="true" />

      {/* Measured contrast scrims preserving headline clarity over the sunrise glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[62%] bg-gradient-to-b from-[#030916]/82 via-[#030916]/36 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#030916]/72 to-transparent"
      />

      {/* Opening Dawn Statement & Primary Free Website Health Check */}
      <div className="relative z-10 mx-auto w-full max-w-[1200px] my-auto pb-8 sm:pb-14">
        <div className="max-w-4xl">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-4 sm:mb-5">
            <span className="text-xs font-medium uppercase tracking-[0.16em] text-[#7FA6FF] whitespace-nowrap">
              FIRST LIGHT / 夜明け
            </span>
            <span className="hidden sm:inline text-white/25" aria-hidden="true">
              ·
            </span>
            <LocaleSwap as="span" className="text-xs text-[#9AB0D1]">
              {locale === 'ja'
                ? '日本の中小企業向け技術パートナー'
                : 'Engineering, Security & AI for Japanese SMBs'}
            </LocaleSwap>
          </div>

          <div>
            <h1
              className={`font-display font-medium text-balance text-[2.35rem] sm:text-[3.85rem] lg:text-[5rem] leading-[1.08] text-[#F5F8FD] ${
                locale === 'ja' ? 'jp-headline' : 'en-headline'
              }`}
            >
              {locale === 'ja' ? (
                <>
                  <span>今のシステムを、</span>
                  <br className="hidden sm:inline" />
                  <span className="font-jp-mincho font-medium text-[#5C93FF]">未来</span>
                  <span>へ。</span>
                </>
              ) : (
                <>
                  <span>Today&apos;s systems, </span>
                  <br className="hidden sm:inline" />
                  <span>ready for </span>
                  <em className="italic font-medium text-[#5C93FF]">what comes next</em>
                  <span>.</span>
                </>
              )}
            </h1>

            <LocaleSwap>
              <p
                className={`mt-4 sm:mt-6 max-w-2xl text-sm sm:text-lg text-[#B4C4DE] ${
                  locale === 'ja' ? 'jp-prose' : 'en-prose'
                }`}
              >
                {locale === 'ja'
                  ? '老朽化した基幹システムの段階刷新から、脆弱性診断と改修、実務に定着する日本語AIの実装まで。顔の見える少人数チームが、日本語で丁寧に伴走します。'
                  : 'From zero-downtime legacy modernization to direct security patching and grounded Japanese AI—delivered by a small, candid engineering team you can talk to directly.'}
              </p>
            </LocaleSwap>
          </div>
        </div>

        <div className="mt-7 sm:mt-10">
          <HealthCheckComposer
            enableMobileDock
            mobileDockAnchorId="hero-dawn-stage"
          />
        </div>
      </div>

      {/* Quiet Bottom Horizon Edge Cue */}
      <div className="relative z-10 mx-auto w-full max-w-[1200px] flex items-center justify-between gap-3 text-[11px] font-mono-code text-[#B4C4DE]/85">
        <span className="truncate tabular-nums">
          35.68° N, 139.65° E ·{' '}
          <LocaleSwap as="span">{locale === 'ja' ? '東京' : 'Tokyo'}</LocaleSwap>
        </span>

        <button
          type="button"
          onClick={scrollToNextSection}
          className="tap-press inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg text-xs font-body font-medium text-[#CFE0FA] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LocaleSwap as="span">
            {locale === 'ja' ? 'サービスを見る' : 'Explore services'}
          </LocaleSwap>
          <ArrowDown className="w-3.5 h-3.5 text-[#7FA6FF]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="tap-press hidden md:inline-flex items-center min-h-[40px] px-2 text-[#B4C4DE]/85 hover:text-[#F5F8FD] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LocaleSwap as="span">
            {locale === 'ja' ? '⌘K でクイック検索' : 'Press ⌘K to search'}
          </LocaleSwap>
        </button>
      </div>
    </section>
  );
}
