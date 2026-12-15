'use client';

import React from 'react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { CipherText } from '@/components/brand/CipherText';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { Reveal } from '@/components/brand/Reveal';
import type { LocalizedText } from '@/lib/i18n/types';

interface BlueVoiceHeadingProps {
  kickerEn: string;
  kickerJa: string;
  as?: 'h1' | 'h2' | 'h3';
  theme?: 'night' | 'day' | 'dawn';
  jaPrefix?: string;
  jaBlue: string;
  jaSuffix?: string;
  enPrefix?: string;
  enBlue: string;
  enSuffix?: string;
  subtitle?: LocalizedText;
  className?: string;
}

export function BlueVoiceHeading({
  kickerEn,
  kickerJa,
  as = 'h2',
  theme = 'day',
  jaPrefix = '',
  jaBlue,
  jaSuffix = '',
  enPrefix = '',
  enBlue,
  enSuffix = '',
  subtitle,
  className = '',
}: BlueVoiceHeadingProps) {
  const { locale } = useLocale();
  const isHero = as === 'h1';

  const kickerColor =
    theme === 'night'
      ? 'text-[#7FA6FF]'
      : theme === 'dawn'
        ? 'text-white/90'
        : 'text-[#1F55D6]';

  const tickColor =
    theme === 'night'
      ? 'bg-gradient-to-r from-[#2A6BFF] to-[#269AD9]'
      : theme === 'dawn'
        ? 'bg-white/75'
        : 'bg-gradient-to-r from-[#2A6BFF] to-[#269AD9]';

  const headingColor =
    theme === 'night' || theme === 'dawn' ? 'text-[#F5F8FD]' : 'text-[#0A1530]';

  const blueVoiceColor =
    theme === 'dawn'
      ? 'text-[#F5F8FD] underline decoration-white/40 underline-offset-8'
      : theme === 'night'
        ? 'text-[#5C93FF]'
        : 'text-[#2A6BFF]';

  const subColor =
    theme === 'night'
      ? 'text-[#8FA3C4]'
      : theme === 'dawn'
        ? 'text-[#F5F8FD]/90'
        : 'text-[#5B6B86]';

  const sizeClass =
    as === 'h1'
      ? 'text-[2.25rem] sm:text-[3.25rem] lg:text-[4.25rem] leading-[1.12]'
      : as === 'h2'
        ? 'text-[1.875rem] sm:text-[2.5rem] lg:text-[3.125rem] leading-[1.18]'
        : 'text-[1.3125rem] sm:text-[1.625rem] leading-[1.28]';

  const HeadingTag = as;

  return (
    <div className={className}>
      <Reveal immediate={isHero} delay={0} y={isHero ? 8 : 10}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-4">
          <span
            aria-hidden="true"
            className={`inline-block w-5 h-[1.5px] rounded-full ${tickColor} origin-left ${isHero ? 'reveal-scale-x' : 'reveal-scale-x-scroll'}`}
          />
          <span
            className={`text-xs font-medium uppercase tracking-[0.16em] ${kickerColor}`}
          >
            {kickerEn}
          </span>
          <span
            className={
              theme === 'night'
                ? 'text-white/25'
                : theme === 'dawn'
                  ? 'text-white/40'
                  : 'text-[#C9D8F5]'
            }
            aria-hidden="true"
          >
            /
          </span>
          <LocaleSwap as="span" className={`text-xs font-medium ${kickerColor}`}>
            {kickerJa}
          </LocaleSwap>
        </div>
      </Reveal>

      <Reveal immediate={isHero} delay={50} y={isHero ? 14 : 16}>
        <HeadingTag
          className={`font-display font-medium text-balance ${sizeClass} ${headingColor} ${
            locale === 'ja' ? 'jp-headline' : 'en-headline'
          }`}
        >
          {locale === 'ja' ? (
            <>
              {jaPrefix && <CipherText text={jaPrefix} />}
              <span className={`font-jp-mincho font-medium ${blueVoiceColor}`}>
                <CipherText text={jaBlue} />
              </span>
              {jaSuffix && <CipherText text={jaSuffix} />}
            </>
          ) : (
            <>
              {enPrefix && <CipherText text={enPrefix} />}
              <em className={`italic font-medium ${blueVoiceColor}`}>
                <CipherText text={enBlue} />
              </em>
              {enSuffix && <CipherText text={enSuffix} />}
            </>
          )}
        </HeadingTag>

        {subtitle && (
          <LocaleSwap>
            <p
              className={`mt-5 max-w-2xl text-base sm:text-[1.0625rem] ${subColor} ${
                locale === 'ja' ? 'jp-prose' : 'en-prose'
              }`}
            >
              {subtitle[locale]}
            </p>
          </LocaleSwap>
        )}
      </Reveal>
    </div>
  );
}
