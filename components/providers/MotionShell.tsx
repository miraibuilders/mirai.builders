'use client';

import React from 'react';
import { useLocale } from '@/components/providers/LocaleProvider';

export function MotionShell({ children }: { children: React.ReactNode }) {
  const { transitionPhase, transitionDirection, transitionSeq, performance } = useLocale();
  const isActive = transitionPhase === 'revealing' && performance.enableHeadlineCipher;
  const toEn = transitionDirection === 'to-en';

  return (
    <>
      {children}

      {isActive && (
        <div
          key={transitionSeq}
          aria-hidden="true"
          data-testid="locale-horizon-trace"
          className="no-print pointer-events-none fixed inset-x-0 top-0 z-[90] overflow-hidden"
        >
          <div
            className={`h-[2px] w-full bg-gradient-to-r from-[#2A6BFF] via-[#269AD9] to-[#F5F8FD] shadow-[0_0_16px_2px_rgba(38,154,217,0.75)] will-change-transform ${toEn ? 'origin-left locale-trace-ltr' : 'origin-right locale-trace-rtl'}`}
          />
          <div className="h-10 w-full locale-trace-glow" />
        </div>
      )}
    </>
  );
}
