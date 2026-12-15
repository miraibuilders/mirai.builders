'use client';

import React from 'react';
import { AlertCircle } from 'lucide-react';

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
    <div
      id={id}
      role={hasErrors ? role : undefined}
      aria-live="polite"
      className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${hasErrors ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'} ${className}`}
    >
      <div className="overflow-hidden">
        {hasErrors && (
          <div key={shakeKey} className={`pt-1.5 ${shakeKey > 0 ? 'field-shake' : ''}`}>
            <div className={`text-xs leading-relaxed space-y-1 ${toneClasses}`}>
              {list.map((text, idx) => (
                <p key={`${idx}-${text}`} className="flex items-start gap-1.5 reveal-fade-up" style={{ animationDelay: `${idx * 35}ms` }}>
                  <AlertCircle
                    className={`w-3.5 h-3.5 mt-[2px] shrink-0 ${iconClasses}`}
                    aria-hidden="true"
                  />
                  <span>{text}</span>
                </p>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
