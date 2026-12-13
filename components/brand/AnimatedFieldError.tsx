'use client';

import React from 'react';
import { AlertCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_OUT_EXPO } from '@/lib/motion';

interface AnimatedFieldErrorProps {
  message?: string | null;
  messages?: string[];
  id?: string;
  role?: 'alert' | 'status';
  variant?: 'dark' | 'light';
  shakeKey?: number;
  className?: string;
}

/**
 * Smooth collapsible error feedback for dark (Night) and light (Day) forms.
 * Animates height, vertical glide, and opacity with a gentle horizontal pulse
 * when an invalid form submission is repeated.
 */
export function AnimatedFieldError({
  message,
  messages,
  id,
  role = 'alert',
  variant = 'light',
  shakeKey = 0,
  className = '',
}: AnimatedFieldErrorProps) {
  const list = messages
    ? messages.filter(Boolean)
    : message
      ? [message]
      : [];
  const hasErrors = list.length > 0;

  const toneClasses =
    variant === 'dark'
      ? 'text-[#FF7A78] bg-[#F0524F]/[0.11] border border-[#F0524F]/35 px-3 py-2 rounded-lg'
      : 'text-[#C82825]';

  const iconClasses = variant === 'dark' ? 'text-[#FF7A78]' : 'text-[#E03B38]';

  return (
    <AnimatePresence initial={false}>
      {hasErrors && (
        <motion.div
          key="field-error-wrap"
          id={id}
          role={role}
          aria-live="polite"
          initial={{ opacity: 0, height: 0, y: -4 }}
          animate={{ opacity: 1, height: 'auto', y: 0 }}
          exit={{ opacity: 0, height: 0, y: -4 }}
          transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
          className={`overflow-hidden ${className}`}
        >
          <div
            key={shakeKey}
            className={`pt-1.5 ${shakeKey > 0 ? 'field-shake' : ''}`}
          >
            <div className={`text-xs leading-relaxed space-y-1 ${toneClasses}`}>
              {list.map((text, idx) => (
                <motion.p
                  key={`${idx}-${text}`}
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.2,
                    delay: idx * 0.035,
                    ease: EASE_OUT_EXPO,
                  }}
                  className="flex items-start gap-1.5"
                >
                  <AlertCircle
                    className={`w-3.5 h-3.5 mt-[2px] shrink-0 ${iconClasses}`}
                    aria-hidden="true"
                  />
                  <span>{text}</span>
                </motion.p>
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
