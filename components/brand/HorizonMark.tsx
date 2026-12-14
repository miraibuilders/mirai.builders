import React from 'react';
import Image from 'next/image';

export function HorizonSymbol({
  className = 'h-6',
  surface = 'dark',
}: {
  className?: string;
  surface?: 'dark' | 'light';
}) {
  const darkLogoVisible = surface === 'light';

  return (
    <span
      role="img"
      aria-label="MIRAI Lab"
      className={`relative inline-block shrink-0 ${className}`}
      style={{ aspectRatio: '1282 / 239' }}
    >
      <Image
        src="/logo-dark.png"
        alt=""
        width={1282}
        height={239}
        className={`absolute inset-0 h-full w-full object-contain object-left transition-opacity duration-300 ${
          darkLogoVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <Image
        src="/logo-light.png"
        alt=""
        width={1282}
        height={239}
        className={`absolute inset-0 h-full w-full object-contain object-left transition-opacity duration-300 ${
          darkLogoVisible ? 'opacity-0' : 'opacity-100'
        }`}
      />
    </span>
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
