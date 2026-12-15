import React from 'react';

export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="route-transition-beam pointer-events-none fixed inset-x-0 top-0 z-[80] h-[2px]"
      />
      <div
        aria-hidden="true"
        className="route-transition-veil pointer-events-none fixed inset-x-0 top-0 z-[75] h-28"
      />
      <div>{children}</div>
    </div>
  );
}
