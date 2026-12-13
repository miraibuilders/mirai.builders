'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { BlueVoiceHeading } from '@/components/brand/BlueVoiceHeading';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { PROOF_FACTS } from '@/lib/config/team';

function CornerBrackets() {
  return (
    <div
      className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
      aria-hidden="true"
    >
      <span className="absolute top-3 left-3 w-3 h-3 border-t border-l border-[#269AD9] rounded-tl-[4px]" />
      <span className="absolute top-3 right-3 w-3 h-3 border-t border-r border-[#269AD9] rounded-tr-[4px]" />
      <span className="absolute bottom-3 left-3 w-3 h-3 border-b border-l border-[#269AD9] rounded-bl-[4px]" />
      <span className="absolute bottom-3 right-3 w-3 h-3 border-b border-r border-[#269AD9] rounded-br-[4px]" />
    </div>
  );
}

function trackSpotlight(e: React.PointerEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

export function CapabilitiesBento() {
  const { locale } = useLocale();

  return (
    <section
      data-hour="night"
      className="relative bg-[#030916] text-[#F5F8FD] py-20 sm:py-28 lg:py-32 px-5 sm:px-10 lg:px-16 overflow-hidden"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-night-dotgrid opacity-75"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-[1200px]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12 sm:mb-14">
          <BlueVoiceHeading
            kickerEn="CAPABILITIES"
            kickerJa="提供領域"
            as="h2"
            theme="night"
            jaPrefix="守りと刷新を、"
            jaBlue="ひとつ"
            jaSuffix="のチームで。"
            enPrefix="Engineering, security, and AI under "
            enBlue="one calm roof"
            enSuffix="."
            subtitle={{
              ja: '調査会社・制作会社・開発ベンダーを分断せず、少人数の専門チームが現場の課題に合わせて一貫実装します。',
              en: 'No fragmented handoffs between security auditors and web agencies. One accountable engineering team builds, hardens, and maintains your stack.',
            }}
          />

          <Link
            href="/services"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#7FA6FF] hover:text-[#F5F8FD] whitespace-nowrap shrink-0 transition-colors group"
          >
            <LocaleSwap as="span">
              {locale === 'ja' ? 'すべてのサービスを見る' : 'Explore all services'}
            </LocaleSwap>
            <ArrowUpRight
              className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* Asymmetric Bento Grid with Cropped Real Deliverable Artifacts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7">
          {/* Card 1: Engineering (Wide 7 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 flex"
          >
            <Link
              href="/services/engineering"
              onPointerMove={trackSpotlight}
              className="group relative w-full rounded-2xl satin-panel spotlight-surface p-6 sm:p-8 flex flex-col justify-between overflow-hidden"
            >
              <CornerBrackets />
              <div>
                <div className="flex items-center justify-between gap-4 text-xs text-[#7FA6FF] mb-3">
                  <span className="uppercase tracking-[0.16em]">01 · ENGINEERING</span>
                  <ArrowUpRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </div>
                <LocaleSwap>
                  <h3 className="font-display text-2xl sm:text-[1.625rem] font-medium text-[#F5F8FD]">
                    {locale === 'ja'
                      ? '基幹・Webシステムの段階的刷新'
                      : 'Incremental Legacy Modernization'}
                  </h3>
                  <p
                    className={`mt-2.5 text-sm text-[#8FA3C4] max-w-xl ${
                      locale === 'ja' ? 'jp-prose' : 'en-prose'
                    }`}
                  >
                    {locale === 'ja'
                      ? 'PHP 5/7 や老朽化した社内ポータルを、日々の業務を止めずに型安全な Next.js / PostgreSQL 基盤へ移行します。'
                      : 'Migrate unsupported PHP and brittle internal portals into typed Next.js and PostgreSQL without interrupting daily operations.'}
                  </p>
                </LocaleSwap>
              </div>

              {/* Artifact: PHP -> Next.js migration diff + deploy pipeline */}
              <div className="mt-7 rounded-xl border border-white/10 bg-[#030916]/90 p-4 sm:p-5 font-mono-code text-xs overflow-hidden transition-transform duration-300 group-hover:translate-x-1">
                <div className="flex items-center justify-between text-[#8FA3C4] pb-2.5 mb-2.5 border-b border-white/10">
                  <span>orders/legacy-cutover.diff</span>
                  <span className="text-[#22C58B]">CI Passed · Zero Downtime</span>
                </div>
                <div className="space-y-1.5 leading-relaxed overflow-x-auto no-scrollbar">
                  <p className="text-[#F0524F]/90 bg-[#F0524F]/10 px-2.5 py-1 rounded whitespace-nowrap">
                    - $rows = mysql_query(&quot;SELECT * FROM orders WHERE id=&quot;.$_GET[&apos;id&apos;]);
                  </p>
                  <p className="text-[#22C58B] bg-[#22C58B]/10 px-2.5 py-1 rounded whitespace-nowrap">
                    + const order = await db.query.orders.findFirst({'{'} where: eq(orders.id, id) {'}'});
                  </p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap items-center gap-4 text-[11px] text-[#8FA3C4]">
                  <span>Build 42s</span>
                  <span aria-hidden="true">·</span>
                  <span>Shadow Parity 100%</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#7FA6FF]">Rollback Ready</span>
                </div>
              </div>
            </Link>
          </motion.div>

          {/* Card 2: Security (5 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.48, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex"
          >
            <Link
              href="/services/security"
              onPointerMove={trackSpotlight}
              className="group relative w-full rounded-2xl satin-panel spotlight-surface p-6 sm:p-8 flex flex-col justify-between overflow-hidden"
            >
              <CornerBrackets />
              <div>
                <div className="flex items-center justify-between gap-4 text-xs text-[#7FA6FF] mb-3">
                  <span className="uppercase tracking-[0.16em]">02 · SECURITY</span>
                  <ArrowUpRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </div>
                <LocaleSwap>
                  <h3 className="font-display text-2xl sm:text-[1.625rem] font-medium text-[#F5F8FD]">
                    {locale === 'ja'
                      ? '脆弱性診断から改修完了まで'
                      : 'Audit & Direct Remediation'}
                  </h3>
                  <p
                    className={`mt-2.5 text-sm text-[#8FA3C4] ${
                      locale === 'ja' ? 'jp-prose' : 'en-prose'
                    }`}
                  >
                    {locale === 'ja'
                      ? '報告書を出して終わりにせず、権限不備・公開管理画面・認証の穴を直接修正します。'
                      : 'We do not stop at a PDF report. Our engineers patch exposed admin paths, broken auth, and TLS gaps directly.'}
                  </p>
                </LocaleSwap>
              </div>

              {/* Artifact: Vulnerability Finding Marked Resolved + Uptime Spark */}
              <div className="mt-7 rounded-xl border border-white/10 bg-[#030916]/90 p-4 sm:p-5 space-y-3 transition-transform duration-300 group-hover:translate-x-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono-code text-[#F5F8FD]">FINDING #SEC-04</span>
                  <span className="font-mono-code text-[#22C58B]">RESOLVED · VERIFIED</span>
                </div>
                <LocaleSwap>
                  <p className="text-xs text-[#8FA3C4] leading-relaxed">
                    {locale === 'ja'
                      ? 'PDF図面URLの認可チェック欠如 → 署名付き短命URL + RLS適用'
                      : 'Unauthenticated document ID enumeration → Signed short-lived URLs + RLS'}
                  </p>
                </LocaleSwap>
                {/* Clean Uptime Graph */}
                <div className="pt-2.5 border-t border-white/10">
                  <div className="flex items-center justify-between text-[11px] font-mono-code text-[#8FA3C4] mb-2">
                    <span>Edge WAF & TLS 1.3</span>
                    <span className="text-[#F5F8FD] tabular-nums">14/14 checks clear</span>
                  </div>
                  <div className="grid grid-cols-12 gap-1 h-2">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <span
                        key={i}
                        className={`rounded-sm transition-opacity duration-300 group-hover:opacity-100 opacity-85 ${
                          i === 3 ? 'bg-[#F5B83D]/85' : 'bg-[#22C58B]/85'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </Link>
          </motion.div>

          {/* Card 3: AI & Web (Full 12 cols split) */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-12"
          >
            <Link
              href="/services/ai-web"
              onPointerMove={trackSpotlight}
              className="group relative rounded-2xl satin-panel spotlight-surface p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center overflow-hidden"
            >
              <CornerBrackets />
              <div className="lg:col-span-5">
                <div className="flex items-center justify-between gap-4 text-xs text-[#7FA6FF] mb-3">
                  <span className="uppercase tracking-[0.16em]">03 · AI & WEB</span>
                  <ArrowUpRight
                    className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </div>
                <LocaleSwap>
                  <h3 className="font-display text-2xl sm:text-[1.625rem] font-medium text-[#F5F8FD]">
                    {locale === 'ja'
                      ? '根拠付き日本語AIと高速Web基盤'
                      : 'Grounded Japanese AI & Fast Web'}
                  </h3>
                  <p
                    className={`mt-2.5 text-sm text-[#8FA3C4] ${
                      locale === 'ja' ? 'jp-prose' : 'en-prose'
                    }`}
                  >
                    {locale === 'ja'
                      ? '社内規定・マニュアルに基づく根拠明記型AI検索と、問い合わせ・CRMへ確実につながるWebサイトを構築します。'
                      : 'Citation-backed Japanese knowledge workflows, PII masking, and fast corporate or e-commerce frontends wired straight into your CRM.'}
                  </p>
                </LocaleSwap>
              </div>

              {/* Bilingual AI Assistant + Live CRM Pipeline Previews */}
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 transition-transform duration-300 group-hover:translate-x-1">
                <div className="rounded-xl border border-white/10 bg-[#030916]/90 p-4 sm:p-5 text-xs space-y-2.5">
                  <div className="flex items-center justify-between text-[#8FA3C4] font-mono-code">
                    <span>{locale === 'ja' ? 'ai-assistant.ja' : 'ai-assistant.en'}</span>
                    <span className="text-[#22C58B]">Grounded</span>
                  </div>
                  <LocaleSwap>
                    <p className="text-[#8FA3C4]">
                      {locale === 'ja'
                        ? 'Q: 冷蔵出荷の当日締め切りは何時ですか？'
                        : 'Q: What is the same-day cutoff for chilled dispatch?'}
                    </p>
                    <p className="text-[#F5F8FD] leading-relaxed mt-2">
                      {locale === 'ja'
                        ? 'A: 関東圏は14:00受注分まで当日出荷です。'
                        : 'A: Orders received by 14:00 JST ship same-day across Kanto.'}
                      <span className="block mt-1.5 font-mono-code text-[11px] text-[#7FA6FF]">
                        {locale === 'ja'
                          ? '出典: 出荷運用規定_2026.pdf (p.8 §2)'
                          : 'Source: dispatch_ops_2026.pdf (p.8 §2)'}
                      </span>
                    </p>
                  </LocaleSwap>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#030916]/90 p-4 sm:p-5 text-xs space-y-2.5">
                  <div className="flex items-center justify-between text-[#8FA3C4] font-mono-code">
                    <span>crm-pipeline</span>
                    <span className="text-[#7FA6FF]">Synced</span>
                  </div>
                  <LocaleSwap>
                    <div className="space-y-1.5 font-mono-code tabular-nums">
                      <div className="flex items-center justify-between py-1 border-b border-white/5">
                        <span className="text-[#F5F8FD]">
                          {locale === 'ja' ? '新規相談受付' : 'New inquiry'}
                        </span>
                        <span className="text-[#22C58B]">
                          {locale === 'ja' ? '通知済 · 0.4s' : 'Notified · 0.4s'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1 border-b border-white/5">
                        <span className="text-[#F5F8FD]">
                          {locale === 'ja' ? '無料診断キュー' : 'Health scan queue'}
                        </span>
                        <span className="text-[#7FA6FF]">
                          {locale === 'ja' ? '自動登録' : 'Auto-queued'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-1">
                        <span className="text-[#F5F8FD]">
                          {locale === 'ja' ? '担当者割当（東京）' : 'Tokyo desk owner'}
                        </span>
                        <span className="text-[#F5B83D]">
                          {locale === 'ja' ? '確認中' : 'Reviewing'}
                        </span>
                      </div>
                    </div>
                  </LocaleSwap>
                </div>
              </div>
            </Link>
          </motion.div>
        </div>

        {/* Real Facts Proof Row (No invented metrics) */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mt-14 pt-10 border-t border-white/10 grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {PROOF_FACTS.map((fact) => (
            <div key={fact.id} className="space-y-1.5">
              <div className="font-display text-3xl sm:text-4xl font-medium text-[#F5F8FD] tabular-nums">
                {fact.value}
              </div>
              <LocaleSwap>
                <div className="text-sm font-medium text-[#7FA6FF]">
                  {fact.label[locale]}
                </div>
                <p className="text-xs text-[#8FA3C4] leading-relaxed mt-1">
                  {fact.detail[locale]}
                </p>
              </LocaleSwap>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
