'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { motion } from 'motion/react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { BlueVoiceHeading } from '@/components/brand/BlueVoiceHeading';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { TEAM_MEMBERS } from '@/lib/config/team';
import { EASE_OUT_EXPO, VIEWPORT_ONCE } from '@/lib/motion';

export function TeamRoster() {
  const { locale } = useLocale();
  const [selectedId, setSelectedId] = useState<string>(TEAM_MEMBERS[0].id);

  return (
    <section
      data-hour="day"
      data-testid="team-roster-section"
      className="bg-[#F5F8FD] text-[#0A1530] py-20 sm:py-28 lg:py-32 px-5 sm:px-10 lg:px-16 border-t border-[#C9D8F5]"
    >
      <div className="mx-auto max-w-[1200px]">
        <div className="mb-12 sm:mb-14">
          <BlueVoiceHeading
            kickerEn="THE TEAM"
            kickerJa="担当チーム"
            as="h2"
            theme="day"
            jaPrefix="誰が担当するか、"
            jaBlue="最初に見える"
            jaSuffix="安心を。"
            enPrefix="The engineers you meet "
            enBlue="do the work"
            enSuffix="."
            subtitle={{
              ja: '営業専任や多重下請けを挟みません。ご相談の窓口から設計・実装・保守まで、この3名が直接責任を持って対応します。',
              en: 'No account managers or layers of outsourcing. The three senior engineers below handle your discovery call, architecture, delivery, and ongoing care directly.',
            }}
          />
        </div>

        {/* 3 Equal-Height Editorial Portraits: Duotone -> Full Color on Hover or Mobile Tap */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-7 items-stretch">
          {TEAM_MEMBERS.map((member, idx) => {
            const isSelected = selectedId === member.id;
            return (
              <motion.article
                key={member.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_ONCE}
                transition={{
                  duration: 0.46,
                  delay: idx * 0.07,
                  ease: EASE_OUT_EXPO,
                }}
                onMouseEnter={() => setSelectedId(member.id)}
                onClick={() => setSelectedId(member.id)}
                className={`tap-press group rounded-2xl paper-card overflow-hidden flex flex-col h-full transition-colors duration-300 cursor-pointer ${
                  isSelected
                    ? 'border-[#2A6BFF] portrait-revealed'
                    : 'hover:border-[#7FA6FF]'
                }`}
              >
                <div className="relative aspect-[3/4] bg-[#030916] overflow-hidden portrait-duotone-wrap shrink-0">
                  <Image
                    src={member.portraitSrc}
                    alt={`${member.name[locale]} — ${member.role[locale]}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    referrerPolicy="no-referrer"
                    className="object-cover object-top portrait-duotone group-hover:scale-[1.03]"
                  />
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#030916]/90 via-[#030916]/42 to-transparent"
                    aria-hidden="true"
                  />
                  <LocaleSwap className="absolute bottom-4 left-5 right-5 text-[#F5F8FD]">
                    <p className="text-xs text-[#9AC0FF]">{member.city[locale]}</p>
                    <h3 className="mt-0.5 font-display text-xl font-medium">
                      {member.name[locale]}
                    </h3>
                  </LocaleSwap>
                </div>

                <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                  <LocaleSwap className="space-y-3">
                    <p className="text-sm font-medium text-[#1F55D6]">
                      {member.role[locale]}
                    </p>
                    <p
                      className={`text-sm text-[#5B6B86] ${
                        locale === 'ja' ? 'jp-prose' : 'en-prose'
                      }`}
                    >
                      {member.bio[locale]}
                    </p>
                  </LocaleSwap>
                  <LocaleSwap>
                    <p className="pt-3.5 border-t border-[#C9D8F5]/75 text-xs text-[#5B6B86]">
                      {member.languages.map((l) => l[locale]).join(' · ')}
                    </p>
                  </LocaleSwap>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
