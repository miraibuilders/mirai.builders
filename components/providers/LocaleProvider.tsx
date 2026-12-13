'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from 'react';
import type { Locale } from '@/lib/i18n/types';
import {
  LITE_PROFILE,
  subscribePerformanceProfile,
  type PerformanceProfile,
} from '@/lib/performance-tier';
import { acquirePointerStore } from '@/lib/pointer-store';

export type LocaleTransitionPhase = 'idle' | 'covering' | 'revealing';
export type LocaleTransitionDirection = 'to-en' | 'to-ja';

interface LocaleContextValue {
  locale: Locale;
  pendingLocale: Locale | null;
  isTransitioning: boolean;
  transitionPhase: LocaleTransitionPhase;
  transitionDirection: LocaleTransitionDirection;
  transitionSeq: number;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  isCommandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  performance: PerformanceProfile;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

const REVEAL_DURATION_MS = 540;

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('ja');
  const [pendingLocale, setPendingLocale] = useState<Locale | null>(null);
  const [transitionPhase, setTransitionPhase] = useState<LocaleTransitionPhase>('idle');
  const [transitionDirection, setTransitionDirection] =
    useState<LocaleTransitionDirection>('to-en');
  const [transitionSeq, setTransitionSeq] = useState<number>(0);
  const [isCommandOpen, setCommandOpen] = useState<boolean>(false);
  const [performance, setPerformance] = useState<PerformanceProfile>(LITE_PROFILE);

  const localeRef = useRef<Locale>('ja');
  const perfRef = useRef<PerformanceProfile>(LITE_PROFILE);
  const endTimerRef = useRef<number | null>(null);

  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);

  useEffect(() => {
    perfRef.current = performance;
  }, [performance]);

  // Hydrate persisted or query-string locale without triggering a decode on load
  useEffect(() => {
    const t = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const paramLang = params.get('lang');
      const saved = window.localStorage.getItem('mirai_locale');
      const initial: Locale =
        paramLang === 'en' || paramLang === 'ja'
          ? paramLang
          : saved === 'en' || saved === 'ja'
            ? saved
            : 'ja';
      localeRef.current = initial;
      setLocaleState(initial);
      document.documentElement.lang = initial;
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  // Subscribe once to adaptive device quality tier & shared zero-reflow pointer store
  useEffect(() => {
    const unsubPerf = subscribePerformanceProfile((nextProfile) => {
      perfRef.current = nextProfile;
      setPerformance(nextProfile);
    });
    const releasePointer = acquirePointerStore();
    return () => {
      unsubPerf();
      releasePointer();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (endTimerRef.current !== null) window.clearTimeout(endTimerRef.current);
    };
  }, []);

  const commitLocaleNow = useCallback((next: Locale, incrementSeq: boolean) => {
    localeRef.current = next;
    setLocaleState(next);
    if (incrementSeq) {
      setTransitionSeq((seq) => seq + 1);
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('mirai_locale', next);
      } catch {
        // Ignore storage quota or private-mode restrictions
      }
      document.documentElement.lang = next;
    }
  }, []);

  const setLocale = useCallback(
    (next: Locale) => {
      if (next === localeRef.current) return;

      if (endTimerRef.current !== null) {
        window.clearTimeout(endTimerRef.current);
        endTimerRef.current = null;
      }

      if (typeof window === 'undefined' || !perfRef.current.enableHeadlineCipher) {
        setPendingLocale(null);
        setTransitionPhase('idle');
        commitLocaleNow(next, false);
        return;
      }

      setPendingLocale(null);
      setTransitionDirection(next === 'en' ? 'to-en' : 'to-ja');
      setTransitionPhase('revealing');
      commitLocaleNow(next, true);

      endTimerRef.current = window.setTimeout(() => {
        endTimerRef.current = null;
        setTransitionPhase('idle');
      }, REVEAL_DURATION_MS);
    },
    [commitLocaleNow]
  );

  const toggleLocale = useCallback(() => {
    setLocale(localeRef.current === 'ja' ? 'en' : 'ja');
  }, [setLocale]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <LocaleContext.Provider
      value={{
        locale,
        pendingLocale,
        isTransitioning: transitionPhase !== 'idle',
        transitionPhase,
        transitionDirection,
        transitionSeq,
        setLocale,
        toggleLocale,
        isCommandOpen,
        setCommandOpen,
        performance,
      }}
    >
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error('useLocale must be used inside LocaleProvider');
  }
  return ctx;
}

export function usePerformanceProfile(): PerformanceProfile {
  return useLocale().performance;
}
