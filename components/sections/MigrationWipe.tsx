'use client';

import React, { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { motion } from 'motion/react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { BlueVoiceHeading } from '@/components/brand/BlueVoiceHeading';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { EASE_OUT_EXPO, SPRING_SNAPPY, VIEWPORT_ONCE } from '@/lib/motion';

const PRESETS = [
  { id: 'before', value: 86, ja: '刷新前', en: 'Legacy' },
  { id: 'split', value: 54, ja: '比較 (54%)', en: 'Split (54%)' },
  { id: 'after', value: 14, ja: '刷新後', en: 'Next.js' },
];

export function MigrationWipe() {
  const { locale } = useLocale();
  const [splitPercent, setSplitPercent] = useState(54);
  const [isDragging, setIsDragging] = useState(false);

  return (
    <section
      data-hour="night"
      className="relative bg-[#071430] text-[#F5F8FD] py-20 sm:py-28 lg:py-32 px-5 sm:px-10 lg:px-16 border-t border-white/10"
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12 sm:mb-14">
          <BlueVoiceHeading
            kickerEn="THE MIGRATION WIPE"
            kickerJa="刷新のビフォー・アフター"
            as="h2"
            theme="night"
            jaPrefix="使い慣れた業務を残したまま、"
            jaBlue="次の基盤"
            jaSuffix="へ。"
            enPrefix="From fragile legacy tables to "
            enBlue="modern clarity"
            enSuffix="."
            subtitle={{
              ja: '地平線を左右に動かして、古いPHP受発注画面（左）が、型安全なNext.js基盤（右）へ置き換わる様子をご確認ください。',
              en: 'Drag the horizon line across to compare a dense legacy PHP ordering screen (left) against its modernized Next.js workspace (right).',
            }}
          />

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="inline-flex items-center p-1 rounded-lg border border-white/12 bg-[#030916]/60">
              {PRESETS.map((preset) => {
                const isClose = Math.abs(splitPercent - preset.value) <= 4;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setIsDragging(false);
                      setSplitPercent(preset.value);
                    }}
                    className={`tap-press relative px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      isClose
                        ? 'text-white'
                        : 'text-[#8FA3C4] hover:text-[#F5F8FD]'
                    }`}
                  >
                    {isClose && (
                      <motion.span
                        layoutId="wipe-preset-pill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-md bg-[#2A6BFF] z-0"
                        aria-hidden="true"
                      />
                    )}
                    <LocaleSwap as="span" className="relative z-10">{preset[locale]}</LocaleSwap>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 text-xs text-[#8FA3C4]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#7FA6FF]" aria-hidden="true" />
              <span className="font-mono-code tabular-nums">{splitPercent}%</span>
            </div>
          </div>
        </div>

        {/* Wipe Panel */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.5, ease: EASE_OUT_EXPO }}
          className="relative rounded-2xl satin-panel overflow-hidden select-none"
        >
          <div className="relative min-h-[380px] sm:min-h-[420px]">
            {/* MODERN LAYER (Right / Full background revealed behind horizon) */}
            <div className="absolute inset-0 bg-[#051028] p-6 sm:p-8 flex flex-col justify-between">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div>
                  <p className="text-[11px] font-mono-code uppercase tracking-wider text-[#7FA6FF]">
                    AFTER · NEXT.JS + POSTGRESQL
                  </p>
                  <LocaleSwap>
                    <h3 className="mt-1 font-display text-lg font-medium text-[#F5F8FD]">
                      {locale === 'ja'
                        ? '受発注・在庫引当ワークスペース'
                        : 'Orders & Live Stock Allocation'}
                    </h3>
                  </LocaleSwap>
                </div>
                <span className="font-mono-code text-xs text-[#22C58B]">
                  TLS 1.3 · 142ms avg
                </span>
              </div>

              <div className="relative my-5 -mx-1 px-1">
                <div className="overflow-x-auto overscroll-x-contain [webkit-overflow-scrolling:touch] pb-1">
                  <table className="w-full min-w-[560px] text-left text-xs sm:text-sm font-mono-code tabular-nums">
                    <thead>
                      <tr className="text-[#8FA3C4] border-b border-white/10">
                        <th className="py-2.5 pr-4 font-medium">Order ID</th>
                        <th className="py-2.5 pr-4 font-medium">Client</th>
                        <th className="py-2.5 pr-4 font-medium">Amount</th>
                        <th className="py-2.5 font-medium">Allocation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 text-[#F5F8FD]">
                      <tr>
                        <td className="py-3 pr-4">ORD-88412</td>
                        <td className="py-3 pr-4 font-body whitespace-nowrap">丸の内フーズ株式会社</td>
                        <td className="py-3 pr-4">¥482,000</td>
                        <td className="py-3 text-[#22C58B] whitespace-nowrap">引当完了 · 14:00便</td>
                      </tr>
                      <tr>
                        <td className="py-3 pr-4">ORD-88413</td>
                        <td className="py-3 pr-4 font-body whitespace-nowrap">横浜冷菓卸売センター</td>
                        <td className="py-3 pr-4">¥196,400</td>
                        <td className="py-3 text-[#7FA6FF] whitespace-nowrap">自動検品中</td>
                      </tr>
                      <tr>
                        <td className="py-3 pr-4">ORD-88414</td>
                        <td className="py-3 pr-4 font-body whitespace-nowrap">株式会社信州マルシェ</td>
                        <td className="py-3 pr-4">¥731,500</td>
                        <td className="py-3 text-[#22C58B] whitespace-nowrap">引当完了 · 伝票済</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#051028] to-transparent sm:hidden" aria-hidden="true" />
              </div>

              <div className="flex items-center justify-between text-xs text-[#8FA3C4] pt-3 border-t border-white/10">
                <LocaleSwap as="span">
                  {locale === 'ja'
                    ? 'CSV手作業転記なし · スマホ確認対応'
                    : 'Zero manual CSV exports · Mobile ready'}
                </LocaleSwap>
                <span className="font-mono-code text-[#7FA6FF]">
                  1.2M+ records indexed
                </span>
              </div>
            </div>

            {/* LEGACY LAYER (Left clipped by splitPercent — sleek muted legacy slate) */}
            <div
              className={`absolute inset-0 bg-[#182030] text-[#CBD5E1] p-6 sm:p-8 flex flex-col justify-between border-r border-[#269AD9] transition-[clip-path] ease-out ${
                isDragging ? 'duration-0' : 'duration-300'
              }`}
              style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-700/80 bg-[#121927] -m-6 sm:-m-8 mb-4 p-4 sm:px-6">
                <div className="font-mono-code text-xs">
                  <span className="font-semibold text-amber-400">
                    BEFORE · PHP 5.6 / HTTP ONLY
                  </span>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    /legacy_admin/order_list.php?page=1
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className="px-2.5 py-1 rounded text-[11px] font-mono-code bg-slate-800/90 border border-slate-600/80 text-slate-300">
                    CSV_EXPORT
                  </span>
                  <span className="px-2.5 py-1 rounded text-[11px] font-mono-code bg-slate-800/90 border border-slate-600/80 text-slate-300">
                    MANUAL_RELOAD
                  </span>
                </div>
              </div>

              <div className="relative my-5 -mx-1 px-1">
                <div className="overflow-x-auto overscroll-x-contain [webkit-overflow-scrolling:touch] pb-1">
                  <table className="w-full min-w-[560px] text-left text-xs border-collapse border border-slate-700/80 bg-[#111827]/75 font-mono-code tabular-nums">
                    <thead>
                      <tr className="bg-slate-800/85 text-slate-300">
                        <th className="px-3 py-2 border border-slate-700/70">ID</th>
                        <th className="px-3 py-2 border border-slate-700/70">CLIENT_CODE</th>
                        <th className="px-3 py-2 border border-slate-700/70">AMOUNT</th>
                        <th className="px-3 py-2 border border-slate-700/70">STATUS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      <tr>
                        <td className="px-3 py-2.5 border border-slate-700/60 text-slate-400">88412</td>
                        <td className="px-3 py-2.5 border border-slate-700/60 whitespace-nowrap">C-00419 (Marunouchi)</td>
                        <td className="px-3 py-2.5 border border-slate-700/60">482000</td>
                        <td className="px-3 py-2.5 border border-slate-700/60 text-rose-400 whitespace-nowrap">MANUAL_CHECK</td>
                      </tr>
                      <tr className="bg-slate-900/50">
                        <td className="px-3 py-2.5 border border-slate-700/60 text-slate-400">88413</td>
                        <td className="px-3 py-2.5 border border-slate-700/60 whitespace-nowrap">C-00812 (Yokohama)</td>
                        <td className="px-3 py-2.5 border border-slate-700/60">196400</td>
                        <td className="px-3 py-2.5 border border-slate-700/60 text-amber-300 whitespace-nowrap">UNALLOCATED</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2.5 border border-slate-700/60 text-slate-400">88414</td>
                        <td className="px-3 py-2.5 border border-slate-700/60 whitespace-nowrap">C-01024 (Shinshu)</td>
                        <td className="px-3 py-2.5 border border-slate-700/60">731500</td>
                        <td className="px-3 py-2.5 border border-slate-700/60 text-slate-400 whitespace-nowrap">WAIT_CSV_BATCH</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#182030] to-transparent sm:hidden" aria-hidden="true" />
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono-code text-slate-400 pt-3 border-t border-slate-700/80">
                <span>Query time: 4,820ms · Mobile unsupported</span>
                <span className="text-amber-400/90">EOL: 2018</span>
              </div>
            </div>

            {/* Vertical Horizon Wipe Line + Light Point */}
            <div
              className={`pointer-events-none absolute top-0 bottom-0 w-[2px] bg-[#269AD9] transition-[left] ease-out ${
                isDragging ? 'duration-0' : 'duration-300'
              }`}
              style={{
                left: `${splitPercent}%`,
                boxShadow: isDragging
                  ? '0 0 28px 5px rgba(38, 154, 217, 0.95)'
                  : '0 0 22px 3px rgba(42, 107, 255, 0.85)',
              }}
              aria-hidden="true"
            >
              <div
                className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#030916] border flex items-center justify-center transition-all duration-200 ${
                  isDragging
                    ? 'scale-110 border-[#7FA6FF] shadow-[0_0_28px_rgba(38,154,217,0.95)]'
                    : 'scale-100 border-[#269AD9] shadow-[0_0_20px_rgba(38,154,217,0.65)]'
                }`}
              >
                <span
                  className={`rounded-full bg-[#F5F8FD] transition-all duration-200 ${
                    isDragging ? 'w-3 h-3' : 'w-2.5 h-2.5'
                  }`}
                />
              </div>
            </div>

            {/* Accessible Interactive Compare Range Slider */}
            <input
              type="range"
              min={8}
              max={92}
              value={splitPercent}
              onPointerDown={() => setIsDragging(true)}
              onPointerUp={() => setIsDragging(false)}
              onPointerCancel={() => setIsDragging(false)}
              onBlur={() => setIsDragging(false)}
              onChange={(e) => setSplitPercent(Number(e.target.value))}
              aria-label={
                locale === 'ja'
                  ? '刷新前後の比較スライダー'
                  : 'Before and after migration comparison slider'
              }
              className="absolute top-0 bottom-0 z-20 h-full w-11 -translate-x-1/2 cursor-ew-resize opacity-0 touch-none"
              style={{ left: `${splitPercent}%` }}
            />
          </div>
        </motion.div>

        {/* Architectural Before -> After Delta Readout */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-5">
          {[
            {
              label: { ja: '一覧応答時間', en: 'Query latency' },
              before: '4,820ms',
              after: '142ms avg',
            },
            {
              label: { ja: '通信・実行基盤', en: 'Transport & runtime' },
              before: 'HTTP / PHP 5.6',
              after: 'TLS 1.3 / Next.js',
            },
            {
              label: { ja: '在庫・伝票連携', en: 'Order handoff' },
              before: locale === 'ja' ? '手動CSV出力' : 'Manual CSV',
              after: locale === 'ja' ? '自動引当・同期' : 'Live sync',
            },
          ].map((item) => (
            <div
              key={item.label.en}
              className="rounded-xl border border-white/10 bg-[#030916]/65 px-4 py-3.5 flex items-center justify-between gap-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#269AD9]/35"
            >
              <LocaleSwap as="span" className="text-xs text-[#9AB0D1]">
                {item.label[locale]}
              </LocaleSwap>
              <span className="font-mono-code text-xs tabular-nums whitespace-nowrap">
                <LocaleSwap as="span" className="text-[#8FA3C4] line-through decoration-[#F0524F]/70 mr-2">
                  {item.before}
                </LocaleSwap>
                <LocaleSwap as="span" className="text-[#22C58B] font-medium">
                  {item.after}
                </LocaleSwap>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
