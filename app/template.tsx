'use client';

import React from 'react';
import { motion } from 'motion/react';
import { EASE_ORBITAL, EASE_OUT_EXPO } from '@/lib/motion';

/**
 * Route-change page transition template ("First Light Settling"):
 * GPU-only opacity & subtle upward settle paired with a luminous orbital transit beam
 * across the top edge. Clears transform cleanly on rest so sticky elements stay pinned.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      {/* Top Horizon Transit Beam */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: [0, 1, 1], opacity: [1, 0.92, 0] }}
        transition={{ duration: 0.62, times: [0, 0.56, 1], ease: EASE_ORBITAL }}
        style={{ transformOrigin: 'left center' }}
        className="pointer-events-none fixed top-0 inset-x-0 h-[2px] z-[80] bg-gradient-to-r from-[#2A6BFF] via-[#269AD9] to-[#F5F8FD] shadow-[0_0_18px_2px_rgba(38,154,217,0.8)] will-change-transform"
      />

      {/* Subtle First Light top veil flash */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0.2 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.44, ease: EASE_ORBITAL }}
        className="pointer-events-none fixed top-0 inset-x-0 h-28 z-[75]"
        style={{
          background:
            'radial-gradient(ellipse 70% 100% at 50% 0%, rgba(38, 154, 217, 0.35), transparent 72%)',
        }}
      />

      <motion.div
        initial={{ opacity: 0.94, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
      >
        {children}
      </motion.div>
    </div>
  );
}
