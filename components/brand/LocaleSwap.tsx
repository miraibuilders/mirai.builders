'use client';

import React from 'react';
import { useLocale } from '@/components/providers/LocaleProvider';

/**
 * Unified optical blur-mist settle wrapper for localized body copy, navigation links,
 * card descriptions, and labels. Synchronized with display headlines on JA <-> EN switches
 * so 100% of page copy transitions in one calm, cohesive motion without popping.
 */
export function LocaleSwap({
  children,
  className = '',
  as = 'div',
}: {
  children: React.ReactNode;
  className?: string;
  as?: 'div' | 'span';
}) {
  const { transitionSeq, performance } = useLocale();
  const shouldMist = transitionSeq > 0 && performance.enableHeadlineCipher;
  const animClass = shouldMist ? 'locale-mist-body' : '';
  const combined = `${animClass} ${className}`.trim() || undefined;

  if (as === 'span') {
    return (
      <span key={shouldMist ? transitionSeq : 0} className={combined}>
        {children}
      </span>
    );
  }
  return (
    <div key={shouldMist ? transitionSeq : 0} className={combined}>
      {children}
    </div>
  );
}
