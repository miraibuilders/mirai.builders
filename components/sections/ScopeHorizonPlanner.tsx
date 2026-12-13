'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarRange, FileText, Globe2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { BlueVoiceHeading } from '@/components/brand/BlueVoiceHeading';
import {
  buildScopePlan,
  type EngagementPace,
  type ScopeDiscipline,
  type SystemState,
} from '@/lib/scope-planner';
import { EASE_OUT_EXPO, SPRING_SILK, SPRING_SNAPPY } from '@/lib/motion';

const DISCIPLINES: readonly { id: ScopeDiscipline; ja: string; en: string }[] = [
  { id: 'engineering', ja: 'システム刷新・移行', en: 'Modernization' },
  { id: 'security', ja: '脆弱性診断・改修', en: 'Security audit' },
  { id: 'ai-web', ja: '日本語AI・Web基盤', en: 'AI & Web' },
];

const STATES: readonly { id: SystemState; ja: string; en: string }[] = [
  { id: 'legacy', ja: 'PHP / オンプレ等', en: 'Legacy PHP / on-prem' },
  { id: 'cms', ja: 'WordPress / CMS', en: 'WordPress / CMS' },
  { id: 'webapp', ja: '既存Webアプリ', en: 'Custom web app' },
  { id: 'docs', ja: '社内PDF・規定集', en: 'Internal PDFs / docs' },
];

const PACES: readonly { id: EngagementPace; ja: string; en: string }[] = [
  { id: 'standard', ja: '通常ペース（業務並行）', en: 'Standard cadence' },
  { id: 'focused', ja: '短期集中（優先対応）', en: 'Focused sprint' },
];

const SEGMENT_COLORS = [
  'bg-[#7FA6FF]',
  'bg-[#269AD9]',
  'bg-[#2A6BFF]',
  'bg-[#F5F8FD]',
] as const;

export function ScopeHorizonPlanner() {
  const { locale } = useLocale();
  const [discipline, setDiscipline] = useState<ScopeDiscipline>('engineering');
  const [state, setState] = useState<SystemState>('legacy');
  const [pace, setPace] = useState<EngagementPace>('standard');

  const plan = buildScopePlan({ discipline, state, pace });
  const planKey = `${discipline}-${state}-${pace}-${locale}`;

  return (
    <section
      data-hour="night"
      data-testid="scope-horizon-planner"
      className="relative bg-[#030916] text-[#F5F8FD] py-20 sm:py-28 px-5 sm:px-10 lg:px-16 border-t border-white/10 overflow-hidden"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-night-dotgrid opacity-65"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-[1200px]">
        <div className="mb-10 sm:mb-12">
          <BlueVoiceHeading
            kickerEn="SCOPE SIMULATOR"
            kickerJa="概算スケジュール試算"
            as="h2"
            theme="night"
            jaPrefix="ご状況に合わせた、"
            jaBlue="現実的な工程"
            jaSuffix="を描く。"
            enPrefix="Preview a realistic "
            enBlue="four-stage roadmap"
            enSuffix="."
            subtitle={{
              ja: '対象領域と現行環境を選ぶと、MIRAI Labの標準的な4フェーズの期間目安・初回成果物・担当チームの連携体制を確認できます。',
              en: 'Choose your discipline, current stack, and cadence to preview typical stage durations, our first deliverable, and how our engineers coordinate the work.',
            }}
          />
        </div>

        <div className="rounded-2xl satin-panel p-5 sm:p-8 lg:p-10 space-y-8">
          {/* Interactive Selectors */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-7 border-b border-white/10">
            <div className="lg:col-span-3 space-y-2.5">
              <span className="block text-[11px] font-medium uppercase tracking-[0.16em] text-[#7FA6FF]">
                01 · {locale === 'ja' ? 'ご希望の領域' : 'Discipline'}
              </span>
              <div className="flex flex-col sm:flex-row lg:flex-col gap-1.5 p-1 rounded-xl bg-[#030916]/90 border border-white/10">
                {DISCIPLINES.map((opt) => {
                  const active = discipline === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`planner-discipline-${opt.id}`}
                      aria-pressed={active}
                      onClick={() => setDiscipline(opt.id)}
                      className={`tap-press relative flex-1 min-h-[40px] px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        active ? 'text-white' : 'text-[#9AB0D1] hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="planner-discipline-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-lg bg-[#2A6BFF] z-0"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{opt[locale]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-2.5">
              <span className="block text-[11px] font-medium uppercase tracking-[0.16em] text-[#7FA6FF]">
                02 · {locale === 'ja' ? '現在のシステム環境' : 'Current environment'}
              </span>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#030916]/90 border border-white/10">
                {STATES.map((opt) => {
                  const active = state === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`planner-state-${opt.id}`}
                      aria-pressed={active}
                      onClick={() => setState(opt.id)}
                      className={`tap-press relative min-h-[42px] px-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        active ? 'text-white' : 'text-[#9AB0D1] hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="planner-state-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-lg bg-[#0D2A6B] border border-[#269AD9]/60 z-0"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{opt[locale]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-3 space-y-2.5">
              <span className="block text-[11px] font-medium uppercase tracking-[0.16em] text-[#7FA6FF]">
                03 · {locale === 'ja' ? '進め方' : 'Cadence'}
              </span>
              <div className="flex flex-col sm:flex-row lg:flex-col gap-1.5 p-1 rounded-xl bg-[#030916]/90 border border-white/10">
                {PACES.map((opt) => {
                  const active = pace === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`planner-pace-${opt.id}`}
                      aria-pressed={active}
                      onClick={() => setPace(opt.id)}
                      className={`tap-press relative flex-1 min-h-[40px] px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        active ? 'text-white' : 'text-[#9AB0D1] hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="planner-pace-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-lg bg-[#0D2A6B] border border-[#269AD9]/60 z-0"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-10">{opt[locale]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {/* Headline & CTA */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={planKey}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
                >
                  <p className="text-xs font-mono-code text-[#7FA6FF] inline-flex items-center gap-1.5">
                    <CalendarRange className="w-3.5 h-3.5" aria-hidden="true" />
                    <span data-testid="planner-total-weeks">{plan.totalWeeksLabel[locale]}</span>
                  </p>
                  <h3 className="mt-1.5 font-display text-xl sm:text-2xl font-medium text-[#F5F8FD]">
                    {plan.headline[locale]}
                  </h3>
                </motion.div>
              </AnimatePresence>
              <Link
                href={plan.contactHref}
                data-testid="planner-contact-cta"
                className="tap-press horizon-shimmer inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-lg bg-[#2A6BFF] hover:bg-[#1F55D6] text-white text-sm font-medium whitespace-nowrap shrink-0 transition-colors group"
              >
                <span>
                  {locale === 'ja' ? 'この前提で無料相談する' : 'Discuss this roadmap'}
                </span>
                <ArrowRight
                  className="w-4 h-4 transition-transform group-hover:translate-x-[3px]"
                  aria-hidden="true"
                />
              </Link>
            </div>

            {/* Persistent Fluid Proportional Horizon Bar */}
            <div className="flex h-2 w-full rounded-full overflow-hidden bg-white/8 gap-1">
              {plan.stages.map((stage, idx) => (
                <motion.div
                  key={stage.index}
                  initial={false}
                  animate={{ width: `${stage.sharePercent}%` }}
                  transition={SPRING_SILK}
                  className={`h-full rounded-full ${SEGMENT_COLORS[idx] ?? 'bg-[#F5F8FD]'}`}
                />
              ))}
            </div>

            {/* Animated 4 Stage Cards + Handoff Strip */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={planKey}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className="space-y-6"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {plan.stages.map((stage, idx) => (
                    <motion.div
                      key={stage.index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.28,
                        delay: idx * 0.04,
                        ease: EASE_OUT_EXPO,
                      }}
                      className="rounded-xl border border-white/10 bg-[#030916]/80 p-4 sm:p-5 flex flex-col justify-between gap-3 transition-colors duration-200 hover:border-[#269AD9]/35"
                    >
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-mono-code">
                          <span className="text-[#7FA6FF]">{stage.index}</span>
                          <span className="text-[#F5F8FD] tabular-nums">
                            {stage.weeksLabel[locale]}
                          </span>
                        </div>
                        <h4 className="mt-2 font-display text-base font-medium text-[#F5F8FD]">
                          {stage.title[locale]}
                        </h4>
                        <p className="mt-1.5 text-xs text-[#9AB0D1] leading-relaxed">
                          {stage.deliverable[locale]}
                        </p>
                      </div>
                      <div className="pt-2.5 border-t border-white/8 text-[11px] font-mono-code text-[#8FA3C4]">
                        {stage.ownerDesk[locale]}
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Honest First Deliverable + 3-Hub Handoff Strip */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs text-[#B4C4DE]">
                  <div className="rounded-xl border border-white/10 bg-[#071430]/55 p-4 flex items-start gap-3">
                    <FileText className="w-4 h-4 text-[#7FA6FF] mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <div className="font-medium text-[#F5F8FD] mb-0.5">
                        {locale === 'ja' ? '初回フェーズの成果物' : 'First-stage deliverable'}
                      </div>
                      <p>{plan.firstDeliverable[locale]}</p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#071430]/55 p-4 flex items-start gap-3">
                    <Globe2 className="w-4 h-4 text-[#269AD9] mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <div className="font-medium text-[#F5F8FD] mb-0.5">
                        {locale === 'ja' ? '3拠点での引き継ぎリズム' : 'Follow-the-sun relay'}
                      </div>
                      <p>{plan.handoffNote[locale]}</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
