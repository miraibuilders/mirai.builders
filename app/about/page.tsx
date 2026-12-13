'use client';

import React from 'react';
import { motion } from 'motion/react';
import { SiteHeader } from '@/components/chrome/SiteHeader';
import { SiteFooter } from '@/components/chrome/SiteFooter';
import { PageMasthead } from '@/components/sections/PageMasthead';
import { TeamRoster } from '@/components/sections/TeamRoster';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { useLocale } from '@/components/providers/LocaleProvider';
import { PROOF_FACTS } from '@/lib/config/team';

export default function AboutPage() {
  const { locale } = useLocale();

  const principles = [
    {
      num: '01',
      jaTitle: '窓口の一貫性と日本語での説明責任',
      enTitle: 'Plain Japanese communication, zero telephone game',
      jaBody:
        '要件定義や仕様のご説明、日々の定例連絡は東京側の代表が日本語で直接担当します。技術用語をそのまま押し付けず、経営判断に必要な選択肢として整理します。',
      enBody:
        'Specifications, weekly progress updates, and contracts are handled directly in native Japanese by our Tokyo lead—translating engineering trade-offs into clear business options.',
    },
    {
      num: '02',
      jaTitle: '誇張しない数値と誠実な診断',
      enTitle: 'Honest diagnostics over inflated vanity metrics',
      jaBody:
        '実体のない「導入社数」や偽のスコア表示は一切行いません。無料診断でも、その場で架空の数値を生成せず、確認すべき事実を正確にお届けします。',
      enBody:
        'No invented client logos, no fabricated browser speed scores. Even our free website health check queues a real passive inspection instead of showing fake instant grades.',
    },
    {
      num: '03',
      jaTitle: '作って終わりにしない継続保守',
      enTitle: 'Built to stay maintainable years after launch',
      jaBody:
        '中小企業にとって最も困るのは「納品後に連絡が取れなくなること」です。構築を担当したメンバー自身が、障害一次対応から定期アップデートまで継続して責任を持ちます。',
      enBody:
        'The hardest problem for SMBs is vendors vanishing after launch. The same engineers who build your system stay on for dependency patching, monitoring, and steady care year-round.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main>
        <PageMasthead
          kickerEn="ABOUT MIRAI LAB"
          kickerJa="私たちについて"
          jaPrefix="小さなチームだからこそ、"
          jaBlue="顔の見える責任"
          jaSuffix="を。"
          enPrefix="Small enough to know every line, "
          enBlue="candid enough"
          enSuffix=" to trust."
          subtitle={{
            ja: 'MIRAI Labは、日本の中小企業が安心してシステム刷新・セキュリティ・AI導入を任せられる「かかりつけの技術パートナー」を目指して設立されました。',
            en: 'MIRAI Lab is an independent engineering, security, and AI/Web partnership built to give Japanese SMBs direct access to senior engineers they can actually talk to.',
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-white/10">
            {PROOF_FACTS.map((fact) => (
              <div key={fact.id}>
                <div className="font-display text-3xl font-medium text-[#F5F8FD] tabular-nums">
                  {fact.value}
                </div>
                <LocaleSwap>
                  <div className="text-xs font-medium text-[#7FA6FF] mt-1">
                    {fact.label[locale]}
                  </div>
                </LocaleSwap>
              </div>
            ))}
          </div>
        </PageMasthead>

        <section
          data-hour="day"
          className="bg-[#F5F8FD] text-[#0A1530] py-20 sm:py-28 lg:py-32 px-5 sm:px-10 lg:px-16"
        >
          <div className="mx-auto max-w-[1200px]">
            <LocaleSwap>
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0A1530] mb-10 sm:mb-12">
                {locale === 'ja' ? '私たちが守る3つの約束' : 'Three working commitments'}
              </h2>
            </LocaleSwap>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7">
              {principles.map((p, idx) => (
                <motion.div
                  key={p.num}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.07,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="group relative overflow-hidden rounded-2xl paper-card p-6 sm:p-8 flex flex-col justify-between gap-3"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 left-6 right-6 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, #2A6BFF 50%, transparent 100%)',
                    }}
                  />
                  <div>
                    <span className="font-mono-code text-xs text-[#1F55D6]">{p.num}</span>
                    <LocaleSwap>
                      <h3 className="mt-2 font-display text-lg font-medium text-[#0A1530]">
                        {locale === 'ja' ? p.jaTitle : p.enTitle}
                      </h3>
                      <p
                        className={`mt-3 text-sm text-[#5B6B86] ${
                          locale === 'ja' ? 'jp-prose' : 'en-prose'
                        }`}
                      >
                        {locale === 'ja' ? p.jaBody : p.enBody}
                      </p>
                    </LocaleSwap>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <TeamRoster />
      </main>
      <SiteFooter />
    </div>
  );
}
