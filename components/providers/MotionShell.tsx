'use client';

import React from 'react';
import { motion, MotionConfig } from 'motion/react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { EASE_ORBITAL, EASE_OUT_EXPO } from '@/lib/motion';

/**
 * Root motion orchestration shell:
 * - Honors OS prefers-reduced-motion across all motion primitives.
 * - During a JA <-> EN switch, glides a subtle luminous 2px top orbital trace beam
 *   across the viewport edge—no full-screen dark curtain or content-hiding wipe—
 *   while display headlines decode cleanly via CipherText and body copy settles in place.
 */
export function MotionShell({ children }: { children: React.ReactNode }) {
  const { transitionPhase, transitionDirection, transitionSeq, performance } = useLocale();
  const isActive = transitionPhase === 'revealing' && performance.enableHeadlineCipher;
  const toEn = transitionDirection === 'to-en';

  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.42, ease: EASE_OUT_EXPO }}
    >
      {children}

      {isActive && (
        <div
          key={transitionSeq}
          aria-hidden="true"
          data-testid="locale-horizon-trace"
          className="no-print pointer-events-none fixed inset-x-0 top-0 z-[90] overflow-hidden"
        >
          <motion.div
            initial={{
              scaleX: 0,
              opacity: 0.95,
              transformOrigin: toEn ? 'left center' : 'right center',
            }}
            animate={{
              scaleX: [0, 1, 1],
              opacity: [0.95, 1, 0],
            }}
            transition={{
              duration: 0.54,
              times: [0, 0.68, 1],
              ease: EASE_ORBITAL,
            }}
            className="h-[2px] w-full bg-gradient-to-r from-[#2A6BFF] via-[#269AD9] to-[#F5F8FD] shadow-[0_0_16px_2px_rgba(38,154,217,0.75)] will-change-transform"
          />
          <motion.div
            initial={{ opacity: 0.14 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.46, ease: EASE_OUT_EXPO }}
            className="h-10 w-full"
            style={{
              background:
                'radial-gradient(ellipse 68% 100% at 50% 0%, rgba(38,154,217,0.34), transparent 76%)',
            }}
          />
        </div>
      )}
    </MotionConfig>
  );
}
