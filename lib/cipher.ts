import type { Locale } from './i18n/types';

const JA_GLYPHS = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモラリルレロワヲン';
const EN_GLYPHS = 'ABCDEFGHJKLMNPRSTUVWXYZabcdefghjkmnpqrstuvwxyz023456789';
const TRAIL_JA = '・∶─╱';
const TRAIL_EN = '·:─/';
const PRESERVE_RE = /[\s。、・.,'’"“”!?？！:;/\-—()（）「」『』&＆0-9]/;

export interface CipherSegments {
  locked: string;
  active: string;
  pending: string;
}

function pickGlyph(pool: string, index: number, step: number, seed: number): string {
  const hash = Math.abs((index * 31 + step * 13 + seed * 47) | 0);
  return pool[hash % pool.length];
}

/**
 * Splits a headline into three calm optical-decode zones moving smoothly left to right:
 * - locked: finalized verbatim target characters
 * - active: narrow luminous leading wave stepping deliberately through script-matched glyphs
 * - pending: restrained subtle cadence ahead of the decoding crest
 */
export function resolveCipherSegments(
  target: string,
  progress: number,
  locale: Locale,
  seed = 1
): CipherSegments {
  if (!target || progress >= 1) {
    return { locked: target, active: '', pending: '' };
  }
  const clamped = Math.max(0, Math.min(1, progress));
  const chars = Array.from(target);
  const len = chars.length;
  if (len === 0) {
    return { locked: target, active: '', pending: '' };
  }

  const pool = locale === 'ja' ? JA_GLYPHS : EN_GLYPHS;
  const trailPool = locale === 'ja' ? TRAIL_JA : TRAIL_EN;
  const waveWidth = Math.max(3, Math.min(6, Math.ceil(len * 0.28)));
  const head = clamped * (len + waveWidth);
  const lockedEnd = Math.max(0, Math.floor(head - waveWidth));
  const activeEnd = Math.min(len, Math.ceil(head));
  const step = Math.floor(clamped * 14);

  let locked = '';
  let active = '';
  let pending = '';

  for (let i = 0; i < len; i++) {
    const ch = chars[i];
    if (i < lockedEnd) {
      locked += ch;
      continue;
    }
    if (PRESERVE_RE.test(ch)) {
      if (i < activeEnd) {
        active += ch;
      } else {
        pending += ch;
      }
      continue;
    }
    const isAsciiInJa = locale === 'ja' && ch.charCodeAt(0) < 128;
    const charPool = isAsciiInJa ? EN_GLYPHS : pool;
    const subtlePool = isAsciiInJa ? TRAIL_EN : trailPool;

    if (i < activeEnd) {
      // Deliberate per-index offset so adjacent characters resolve like a ripple, not a glitch flash
      const cellStep = Math.floor((clamped * 16) + i * 0.35);
      active += pickGlyph(charPool, i, cellStep, seed);
    } else {
      pending += (i + step + seed) % 3 === 0
        ? pickGlyph(subtlePool, i, Math.floor(step * 0.5), seed)
        : pickGlyph(charPool, i, Math.floor(step * 0.35), seed + 7);
    }
  }

  return { locked, active, pending };
}

/**
 * Returns the flat cipher-decode string for unit tests and plain-text surfaces.
 * Strictly returns the exact target string once progress reaches 1.
 */
export function resolveCipherFrame(
  target: string,
  progress: number,
  locale: Locale,
  seed = 1
): string {
  const seg = resolveCipherSegments(target, progress, locale, seed);
  return seg.locked + seg.active + seg.pending;
}
