'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { BlueVoiceHeading } from '@/components/brand/BlueVoiceHeading';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { HOME_FAQS } from '@/lib/content/faq';
import { EASE_OUT_EXPO, SPRING_SNAPPY, VIEWPORT_ONCE } from '@/lib/motion';

export function FaqAccordion() {
  const { locale } = useLocale();
  const [openId, setOpenId] = useState<string | null>(HOME_FAQS[0].id);

  return (
    <section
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
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_ONCE}
                transition={{
                  duration: 0.42,
                  delay: Math.min(idx * 0.04, 0.2),
                  ease: EASE_OUT_EXPO,
                }}
                className="relative py-5 sm:py-6 pl-4 sm:pl-5 transition-colors"
              >
                {isOpen && (
                  <motion.span
                    layoutId="faq-active-bar"
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute left-0 top-5 bottom-5 w-[2.5px] rounded-full bg-gradient-to-b from-[#269AD9] via-[#2A6BFF] to-[#7FA6FF]"
                  />
                )}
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
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={SPRING_SNAPPY}
                    aria-hidden="true"
                    className={`w-8 h-8 rounded-full border shrink-0 inline-flex items-center justify-center transition-colors duration-200 ${
                      isOpen
                        ? 'border-[#2A6BFF]/40 bg-[#2A6BFF]/10 text-[#1F55D6]'
                        : 'border-[#C9D8F5] bg-white/80 text-[#5B6B86] group-hover:border-[#2A6BFF]/35 group-hover:text-[#1F55D6]'
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="faq-body"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
                      className="overflow-hidden"
                    >
                      <motion.p
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                        className={`pt-3 pr-10 text-sm sm:text-[0.95rem] text-[#5B6B86] ${
                          locale === 'ja' ? 'jp-prose' : 'en-prose'
                        }`}
                      >
                        <LocaleSwap as="span">{item.answer[locale]}</LocaleSwap>
                      </motion.p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
