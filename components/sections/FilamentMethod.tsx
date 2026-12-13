'use client';

import React, { useState } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion, type Variants } from 'motion/react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { BlueVoiceHeading } from '@/components/brand/BlueVoiceHeading';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { FILAMENT_STEPS } from '@/lib/content/services';
import { EASE_OUT_EXPO, SPRING_SILK, SPRING_SNAPPY, VIEWPORT_ONCE } from '@/lib/motion';

const STEP_SCOPES: Record<
  (typeof FILAMENT_STEPS)[number]['key'],
  { ja: string; en: string }
> = {
  audit: { ja: 'コード・構成・公開面の可視化', en: 'Code, infra & exposure map' },
  secure: { ja: 'TLS・認証・バックアップ強化', en: 'TLS, auth & backup hardening' },
  modernize: { ja: '業務を止めない段階的移行', en: 'Parallel zero-downtime cutover' },
  care: { ja: '稼働監視・更新・日本語サポート', en: 'Uptime watch & monthly care' },
};

const stagePanelVariants: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction * 18,
  }),
  center: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.28,
      ease: EASE_OUT_EXPO,
    },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -14,
    transition: {
      duration: 0.2,
      ease: EASE_OUT_EXPO,
    },
  }),
};

export function FilamentMethod() {
  const { locale } = useLocale();
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const activeStep = FILAMENT_STEPS[activeIndex];
  const progressRatio = activeIndex / (FILAMENT_STEPS.length - 1);

  const handleSelectStage = (idx: number) => {
    if (idx === activeIndex) return;
    setDirection(idx > activeIndex ? 1 : -1);
    setActiveIndex(idx);
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleSelectStage((idx + 1) % FILAMENT_STEPS.length);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handleSelectStage((idx - 1 + FILAMENT_STEPS.length) % FILAMENT_STEPS.length);
    }
  };

  return (
    <section
      data-hour="night"
      className="relative bg-gradient-to-b from-[#071430] via-[#050E24] to-[#030916] pt-20 sm:pt-28 lg:pt-32 border-t border-white/10"
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-10 lg:px-16 pb-20 sm:pb-24">
        <BlueVoiceHeading
          kickerEn="HOW WE WORK"
          kickerJa="進め方（4段階）"
          as="h2"
          theme="night"
          jaPrefix="予測できる、"
          jaBlue="4つの段階"
          jaSuffix="で安全に進めます。"
          enPrefix="A visible four-step process from audit to "
          enBlue="quiet care"
          enSuffix="."
          subtitle={{
            ja: 'いきなり作り変えません。現状を可視化し、土台を固めてから、業務に合わせて段階的に移行します。',
            en: 'We never jump straight into a risky rewrite. Every engagement moves along one clear filament from discovery to long-term care.',
          }}
        />

        {/* Redesigned Obsidian Orbital Stepper */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
          className="mt-12 sm:mt-14 rounded-2xl satin-panel p-5 sm:p-8 lg:p-10 text-[#F5F8FD]"
        >
          {/* Connected Orbital Rail (Desktop) */}
          <div className="hidden md:block relative px-[12.5%] mb-6" aria-hidden="true">
            <div className="relative h-[2px] w-full rounded-full bg-white/10 overflow-hidden">
              <motion.div
                initial={false}
                animate={{ scaleX: Math.max(0.03, progressRatio) }}
                transition={SPRING_SILK}
                className="h-full w-full origin-left bg-gradient-to-r from-[#2A6BFF] via-[#269AD9] to-[#7FA6FF] shadow-[0_0_12px_rgba(38,154,217,0.8)]"
              />
            </div>
            <div className="absolute inset-0 flex items-center justify-between">
              {FILAMENT_STEPS.map((step, idx) => {
                const passed = idx <= activeIndex;
                const current = idx === activeIndex;
                return (
                  <span
                    key={step.key}
                    className={`w-3 h-3 rounded-full border transition-all duration-300 ${
                      current
                        ? 'scale-125 bg-[#F5F8FD] border-[#269AD9] shadow-[0_0_14px_rgba(38,154,217,0.9)]'
                        : passed
                          ? 'bg-[#2A6BFF] border-[#7FA6FF]'
                          : 'bg-[#050D1F] border-white/25'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* 4 Structured Milestone Nodes: Number -> Duration -> Title -> Focus */}
          <div
            role="tablist"
            aria-label={locale === 'ja' ? '導入プロセス4段階' : 'Four-stage method'}
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4"
          >
            {FILAMENT_STEPS.map((step, idx) => {
              const selected = idx === activeIndex;
              const passed = idx <= activeIndex;
              return (
                <button
                  key={step.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleSelectStage(idx)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`tap-press group relative text-left p-4 sm:p-5 rounded-xl border transition-colors duration-300 cursor-pointer flex flex-col justify-between gap-3 ${
                    selected
                      ? 'border-[#269AD9]/80 text-white'
                      : 'bg-[#040B1B]/90 border-white/10 hover:border-white/25'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="filament-active-card"
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-gradient-to-b from-[#103078]/95 to-[#091B45]/95 z-0 shadow-[inset_0_1px_0_rgba(127,166,255,0.4),0_14px_30px_-14px_rgba(42,107,255,0.5)]"
                    />
                  )}

                  <div className="relative z-10 w-full space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-full font-mono-code text-xs font-medium border transition-colors duration-300 ${
                          passed
                            ? 'bg-[#2A6BFF] border-[#7FA6FF] text-white shadow-[0_0_12px_rgba(42,107,255,0.45)]'
                            : 'bg-[#030916] border-white/20 text-[#8FA3C4]'
                        }`}
                      >
                        {step.number}
                      </span>
                      <LocaleSwap as="span" className="font-mono-code text-[11px] text-[#8CB2FF] tabular-nums">
                        {step.duration[locale]}
                      </LocaleSwap>
                    </div>

                    <LocaleSwap>
                      <div className="font-display text-lg sm:text-[1.1875rem] font-medium text-[#F5F8FD] flex items-center justify-between gap-2">
                        <span>{step.title[locale]}</span>
                        <ChevronRight
                          className={`w-4 h-4 transition-transform duration-200 ${
                            selected
                              ? 'text-[#7FA6FF] translate-x-0.5'
                              : 'text-[#5B6B86] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5'
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-1 text-xs text-[#9AB0D1] leading-snug">
                        {STEP_SCOPES[step.key][locale]}
                      </p>
                    </LocaleSwap>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Stage Detail */}
          <div
            role="tabpanel"
            className="mt-7 pt-7 border-t border-white/10 min-h-[188px] overflow-x-clip"
          >
            <AnimatePresence mode="wait" custom={direction} initial={false}>
              <motion.div
                key={activeStep.key}
                custom={direction}
                variants={stagePanelVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start will-change-transform"
              >
                <div className="lg:col-span-7">
                  <LocaleSwap>
                    <div className="flex items-center gap-3 text-xs font-mono-code text-[#7FA6FF] mb-2">
                      <span>STAGE {activeStep.number}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeStep.duration[locale]}</span>
                    </div>
                    <h3 className="font-display text-2xl font-medium text-[#F5F8FD]">
                      {activeStep.title[locale]}
                    </h3>
                    <p
                      className={`mt-3 text-sm sm:text-base text-[#9AB0D1] ${
                        locale === 'ja' ? 'jp-prose' : 'en-prose'
                      }`}
                    >
                      {activeStep.summary[locale]}
                    </p>
                  </LocaleSwap>
                </div>

                <div className="lg:col-span-5 rounded-xl border border-white/12 bg-[#030916]/80 p-5">
                  <LocaleSwap>
                    <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#7FA6FF] mb-3.5">
                      {locale === 'ja' ? 'この段階の成果物' : 'Stage deliverables'}
                    </p>
                    <ul className="space-y-3">
                      {activeStep.deliverables.map((d, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 text-sm text-[#F5F8FD]"
                        >
                          <span className="mt-0.5 shrink-0 inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#22C58B]/15 text-[#22C58B]">
                            <Check className="w-3 h-3" aria-hidden="true" />
                          </span>
                          <span>{d[locale]}</span>
                        </li>
                      ))}
                    </ul>
                  </LocaleSwap>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      {/* Clean Obsidian -> Paper Day Architectural Dawn Horizon Bridge */}
      <div
        aria-hidden="true"
        className="relative h-20 sm:h-28 w-full bg-gradient-to-b from-[#030916] via-[#13295C] to-[#F5F8FD]"
      >
        <div
          className="pointer-events-none absolute top-0 inset-x-0 h-px opacity-80"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(42,107,255,0.6) 28%, rgba(127,166,255,0.85) 50%, rgba(42,107,255,0.6) 72%, transparent 100%)',
          }}
        />
      </div>
    </section>
  );
}
