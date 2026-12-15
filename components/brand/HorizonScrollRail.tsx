import React from 'react';

export function HorizonScrollRail() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] bg-transparent"
    >
      <div className="horizon-scroll-rail-bar h-full w-full" />
    </div>
  );
}
