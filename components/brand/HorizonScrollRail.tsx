'use client';

import React from 'react';
import { motion, useScroll, useSpring } from 'motion/react';

export function HorizonScrollRail() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 34,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 inset-x-0 z-[60] h-[2px] bg-transparent"
    >
      <motion.div
        style={{
          scaleX,
          transformOrigin: '0% 50%',
          background:
            'linear-gradient(90deg, #2A6BFF 0%, #269AD9 68%, #F5F8FD 100%)',
          boxShadow: '0 0 10px rgba(38, 154, 217, 0.72)',
        }}
        className="h-full w-full"
      />
    </div>
  );
}
