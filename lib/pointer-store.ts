'use client';

/**
 * Shared zero-reflow pointer horizon store.
 * Maintains damped normalized coordinates [x, y] in [0..1] via a single passive
 * listener so WebGL shaders never call getComputedStyle() inside rAF loops.
 */
interface SunPointerState {
  targetX: number;
  targetY: number;
  currentX: number;
  currentY: number;
  active: boolean;
}

const state: SunPointerState = {
  targetX: 0.54,
  targetY: 0.46,
  currentX: 0.54,
  currentY: 0.46,
  active: false,
};

let refCount = 0;
let rafId: number | null = null;
let lastTs = 0;
const subscribers = new Set<() => void>();

function writeCssVars(x: number, y: number) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement.style;
  root.setProperty('--sun-x', `${(x * 100).toFixed(2)}%`);
  root.setProperty('--sun-y', `${(y * 100).toFixed(2)}%`);
}

function tick(ts: number) {
  rafId = null;
  const dt = lastTs > 0 ? Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)) : 0.016;
  lastTs = ts;

  const alpha = 1 - Math.exp(-7.5 * dt);
  state.currentX += (state.targetX - state.currentX) * alpha;
  state.currentY += (state.targetY - state.currentY) * alpha;

  writeCssVars(state.currentX, state.currentY);
  subscribers.forEach((cb) => cb());

  const settled =
    Math.abs(state.targetX - state.currentX) < 0.0008 &&
    Math.abs(state.targetY - state.currentY) < 0.0008;

  if (!settled && refCount > 0 && !document.hidden) {
    rafId = window.requestAnimationFrame(tick);
  } else {
    state.currentX = state.targetX;
    state.currentY = state.targetY;
    writeCssVars(state.currentX, state.currentY);
    lastTs = 0;
  }
}

function schedule(nx: number, ny: number) {
  const clampedX = Math.max(0.08, Math.min(0.92, nx));
  const clampedY = Math.max(0.08, Math.min(0.92, ny));
  if (
    Math.abs(clampedX - state.targetX) < 0.0005 &&
    Math.abs(clampedY - state.targetY) < 0.0005
  ) {
    return;
  }
  state.targetX = clampedX;
  state.targetY = clampedY;
  state.active = true;
  if (rafId === null && typeof window !== 'undefined' && !document.hidden) {
    lastTs = 0;
    rafId = window.requestAnimationFrame(tick);
  }
}

let hasFinePointer = true;

function onPointerMove(e: PointerEvent) {
  if (!hasFinePointer || (e.pointerType !== 'mouse' && e.pointerType !== 'pen')) return;
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  schedule(e.clientX / w, e.clientY / h);
}

function onScroll() {
  if (hasFinePointer) return;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
  schedule(0.24 + progress * 0.52, 0.48);
}

function attachGlobals() {
  if (typeof window === 'undefined') return;
  hasFinePointer = window.matchMedia('(pointer: fine)').matches;
  writeCssVars(state.currentX, state.currentY);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
}

function detachGlobals() {
  if (typeof window === 'undefined') return;
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('scroll', onScroll);
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
  lastTs = 0;
}

export function getSunPointer(): { x: number; y: number } {
  return { x: state.currentX, y: state.currentY };
}

export function acquirePointerStore(onUpdate?: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (onUpdate) subscribers.add(onUpdate);
  if (!reduced) {
    if (refCount === 0) attachGlobals();
    refCount += 1;
  }
  return () => {
    if (onUpdate) subscribers.delete(onUpdate);
    if (!reduced) {
      refCount = Math.max(0, refCount - 1);
      if (refCount === 0) detachGlobals();
    }
  };
}
