'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { BlueVoiceHeading } from '@/components/brand/BlueVoiceHeading';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { Reveal } from '@/components/brand/Reveal';
import { HOME_FAQS } from '@/lib/content/faq';

export function FaqAccordion() {
  const { locale } = useLocale();
  const [openId, setOpenId] = useState<string | null>(HOME_FAQS[0].id);

  return (
    <section
      id="faq"
      data-hour="day"
      className="bg-[#F5F8FD] text-[#0A1530] py-20 sm:py-28 lg:py-32 px-5 sm:px-10 lg:px-16 border-t border-[#C9D8F5]"
    >
      <div className="mx-auto max-w-[1200px] grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 lg:sticky lg:top-28">
          <BlueVoiceHeading
            kickerEn="FAQ"
            kickerJa="よくあるご質問"
            as="h2"
            theme="day"
            jaPrefix="ご相談前の疑問に、"
            jaBlue="率直に"
            jaSuffix="お答えします。"
            enPrefix="Direct answers before we "
            enBlue="ever meet"
            enSuffix="."
          />
        </div>

        <div className="lg:col-span-7 divide-y divide-[#C9D8F5] border-y border-[#C9D8F5]">
          {HOME_FAQS.map((item, idx) => {
            const isOpen = openId === item.id;
            return (
              <Reveal key={item.id} delay={Math.min(idx * 40, 200)} y={12}>
                <div className="relative py-5 sm:py-6 pl-4 sm:pl-5 transition-colors">
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-5 bottom-5 w-[2.5px] rounded-full bg-gradient-to-b from-[#269AD9] via-[#2A6BFF] to-[#7FA6FF] transition-opacity duration-200 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
                  />
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    className="tap-press w-full text-left flex items-center justify-between gap-4 py-1 focus:outline-none group cursor-pointer"
                  >
                    <LocaleSwap className="flex-1 min-w-0">
                      <span
                        className={`font-display text-base sm:text-lg font-medium transition-colors duration-200 ${
                          isOpen
                            ? 'text-[#1F55D6]'
                            : 'text-[#0A1530] group-hover:text-[#1F55D6]'
                        } ${locale === 'ja' ? 'jp-headline' : 'en-headline'}`}
                      >
                        {item.question[locale]}
                      </span>
                    </LocaleSwap>
                    <span
                      aria-hidden="true"
                      className={`w-8 h-8 rounded-full border shrink-0 inline-flex items-center justify-center transition-all duration-200 ${
                        isOpen
                          ? 'border-[#2A6BFF]/40 bg-[#2A6BFF]/10 text-[#1F55D6] rotate-180'
                          : 'border-[#C9D8F5] bg-white/80 text-[#5B6B86] group-hover:border-[#2A6BFF]/35 group-hover:text-[#1F55D6]'
                      }`}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </span>
                  </button>
                  <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                    <div className="overflow-hidden">
                      <p
                        className={`pt-3 pr-10 text-sm sm:text-[0.95rem] text-[#5B6B86] ${
                          locale === 'ja' ? 'jp-prose' : 'en-prose'
                        }`}
                      >
                        <LocaleSwap as="span">{item.answer[locale]}</LocaleSwap>
                      </p>
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
