import React from 'react';

export function HorizonSymbol({ className = 'w-6 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 16"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <line
        x1="2"
        y1="10"
        x2="26"
        y2="10"
        stroke="#269AD9"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="14" cy="10" r="3" fill="#2A6BFF" />
      <circle cx="14" cy="10" r="1.4" fill="#F5F8FD" />
    </svg>
  );
}

export function HorizonLine({
  className = '',
  sunPosition = 50,
  variant = 'night',
}: {
  className?: string;
  sunPosition?: number;
  variant?: 'night' | 'day' | 'dawn';
}) {
  const lineColor =
    variant === 'day'
      ? 'bg-[#C9D8F5]'
      : variant === 'dawn'
        ? 'bg-white/30'
        : 'bg-white/15';

  return (
    <div
      className={`relative w-full h-px ${lineColor} ${className}`}
      aria-hidden="true"
    >
      <div
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-[2px] w-24 rounded-full pointer-events-none"
        style={{
          left: `var(--sun-x, ${sunPosition}%)`,
          background:
            'linear-gradient(90deg, transparent 0%, #269AD9 35%, #F5F8FD 50%, #269AD9 65%, transparent 100%)',
        }}
      />
      <div
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#269AD9] pointer-events-none"
        style={{
          left: `var(--sun-x, ${sunPosition}%)`,
          boxShadow: '0 0 12px 2px rgba(42, 107, 255, 0.7)',
        }}
      />
    </div>
  );
}
