import React from 'react';

export function OrbitalDawnFallback() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#030916]"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 88% 54% at var(--sun-x, 54%) 72%, rgba(42,107,255,0.28) 0%, rgba(13,42,107,0.34) 36%, rgba(7,20,48,0.62) 64%, #030916 100%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 30% at var(--sun-x, 54%) 64%, rgba(38,154,217,0.48) 0%, rgba(127,166,255,0.20) 44%, transparent 78%)',
        }}
      />
      <div
        className="absolute left-1/2 top-[65%] sm:top-[64%] w-[240vw] sm:w-[195vw] aspect-square -translate-x-1/2 rounded-full bg-[#030A1A]"
        style={{
          borderTop: '2px solid rgba(190, 224, 255, 0.92)',
          boxShadow:
            '0 -4px 18px rgba(245, 248, 253, 0.55), 0 -18px 64px rgba(38, 154, 217, 0.52), 0 -48px 140px rgba(42, 107, 255, 0.36), inset 0 22px 60px rgba(38, 154, 217, 0.22)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-[32%] opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(1.5px 1.5px at 56% 52%, rgba(255,226,174,0.9), transparent), radial-gradient(2px 2px at 58% 56%, rgba(255,226,174,0.95), transparent), radial-gradient(1.5px 1.5px at 53% 58%, rgba(127,166,255,0.85), transparent), radial-gradient(1.5px 1.5px at 46% 62%, rgba(255,226,174,0.85), transparent), radial-gradient(2px 2px at 41% 66%, rgba(255,226,174,0.9), transparent), radial-gradient(1.5px 1.5px at 36% 70%, rgba(127,166,255,0.8), transparent), radial-gradient(1.5px 1.5px at 62% 44%, rgba(255,226,174,0.75), transparent), radial-gradient(1.5px 1.5px at 66% 36%, rgba(127,166,255,0.75), transparent), radial-gradient(1.5px 1.5px at 30% 75%, rgba(255,226,174,0.75), transparent)',
        }}
      />
    </div>
  );
}
