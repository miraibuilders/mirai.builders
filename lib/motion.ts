import type { Transition, Variants } from 'motion/react';

/**
 * Unified "First Light Orbital" motion physics tokens.
 * Tuned strictly around GPU-composited transforms (x, y, scale, opacity, clip-path)
 * so transitions remain responsive at 60/120Hz on mobile devices without blur stalls.
 */
export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;
export const EASE_ORBITAL = [0.22, 1, 0.36, 1] as const;
export const EASE_IN_OUT_SMOOTH = [0.4, 0, 0.2, 1] as const;

export const SPRING_SNAPPY: Transition = {
  type: 'spring',
  stiffness: 460,
  damping: 34,
  mass: 0.72,
};

export const SPRING_SILK: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 30,
  mass: 0.85,
};

export const SPRING_PANEL: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 34,
  mass: 0.88,
};

export const SPRING_PRESS: Transition = {
  type: 'spring',
  stiffness: 580,
  damping: 30,
};

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.1,
} as const;

export const REVEAL_UP_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      delay,
      ease: EASE_OUT_EXPO,
    },
  }),
};

export const MODAL_BACKDROP_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.22, ease: EASE_ORBITAL } },
  exit: { opacity: 0, transition: { duration: 0.18, ease: EASE_ORBITAL } },
};
