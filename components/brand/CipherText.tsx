'use client';

import React from 'react';
import { useLocale } from '@/components/providers/LocaleProvider';

interface CipherTextProps {
  text: string;
  className?: string;
}

/**
 * Unified optical blur-mist settle for primary display headlines on JA <-> EN transitions.
 * Replaces multi-glyph scrambling so all localized headings resolve smoothly in lockstep
 * with body copy across the page.
 */
export function CipherText({ text, className = '' }: CipherTextProps) {
  const { transitionSeq, performance } = useLocale();
  const shouldMist = transitionSeq > 0 && performance.enableHeadlineCipher;
  const combined = `${shouldMist ? 'locale-mist-headline' : ''} ${className}`.trim() || undefined;

  return (
    <span key={shouldMist ? transitionSeq : 0} className={combined}>
      {text}
    </span>
  );
}
