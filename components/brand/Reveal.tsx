'use client';

import React, { useEffect, useRef, useState } from 'react';

type RevealProps = {
  as?: keyof React.JSX.IntrinsicElements;
  className?: string;
  children: React.ReactNode;
  delay?: number;
  y?: number;
  immediate?: boolean;
  once?: boolean;
  style?: React.CSSProperties;
};

export function Reveal({
  as: Tag = 'div',
  className = '',
  children,
  delay = 0,
  y = 16,
  immediate = false,
  once = true,
  style,
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(() => {
    if (immediate) return true;
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (visible) return;
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            if (once) obs.disconnect();
          } else if (!once) {
            setVisible(false);
          }
        });
      },
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [once, visible]);

  const Comp = Tag as React.ElementType;
  return (
    <Comp
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0,0,0)' : `translate3d(0,${y}px,0)`,
        transition: visible
          ? `opacity 480ms cubic-bezier(0.16,1,0.3,1) ${delay}ms, transform 480ms cubic-bezier(0.16,1,0.3,1) ${delay}ms`
          : 'none',
        willChange: visible ? undefined : 'opacity, transform',
        ...style,
      }}
    >
      {children}
    </Comp>
  );
}
