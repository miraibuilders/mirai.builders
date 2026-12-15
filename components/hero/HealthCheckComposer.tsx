'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Loader2, ShieldCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { AnimatedFieldError } from '@/components/brand/AnimatedFieldError';
import { validateHealthCheckInput } from '@/lib/validation';
import { EASE_ORBITAL, EASE_OUT_EXPO, SPRING_SILK, SPRING_SNAPPY } from '@/lib/motion';

interface QueuedResponse {
  referenceId: string;
  domain: string;
  email: string;
  checks: { id: string; ja: string; en: string }[];
}

const DEFAULT_CHECKS = [
  { id: 'ssl', ja: 'SSL / TLS 証明書と暗号強度', en: 'SSL / TLS & cipher configuration' },
  { id: 'cms', ja: 'CMS・公開フレームワークのバージョン確認', en: 'Exposed CMS & framework versions' },
  { id: 'speed', ja: '表示速度・Core Web Vitals 計測', en: 'Page speed & Core Web Vitals' },
  { id: 'mobile', ja: 'スマートフォン表示・導線の確認', en: 'Mobile viewport & tap readiness' },
  { id: 'admin', ja: '管理画面パスや不要な公開面の点検', en: 'Exposed admin paths & security headers' },
];

export function HealthCheckComposer({
  enableMobileDock = true,
  mobileDockAnchorId = 'health-check',
}: {
  enableMobileDock?: boolean;
  mobileDockAnchorId?: string;
}) {
  const { locale } = useLocale();
  const [url, setUrl] = useState('');
  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, { ja: string; en: string }>>({});
  const [errorPulse, setErrorPulse] = useState(0);
  const [serverError, setServerError] = useState<{ ja: string; en: string } | null>(null);
  const [received, setReceived] = useState<QueuedResponse | null>(null);
  const [showMobileDock, setShowMobileDock] = useState(false);
  const [highlighted, setHighlighted] = useState(false);

  useEffect(() => {
    const onHighlight = () => {
      setHighlighted(true);
      window.setTimeout(() => setHighlighted(false), 1600);
    };
    window.addEventListener('mirai:highlight-health-check', onHighlight);
    return () => window.removeEventListener('mirai:highlight-health-check', onHighlight);
  }, []);

  useEffect(() => {
    if (!enableMobileDock) return;
    const onScroll = () => {
      const anchorEl = document.getElementById(mobileDockAnchorId);
      if (!anchorEl) return;
      const rect = anchorEl.getBoundingClientRect();
      setShowMobileDock(rect.bottom < 80);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [enableMobileDock, mobileDockAnchorId]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const clearFieldError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field] && !prev._form) return prev;
      const next = { ...prev };
      delete next[field];
      delete next._form;
      return next;
    });
    if (serverError) setServerError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const check = validateHealthCheckInput({ url, email, honeypot });
    if (!check.ok || !check.data) {
      setErrors(check.errors);
      setErrorPulse((n) => n + 1);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const res = await fetch('/api/health-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, email, honeypot }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json?.errors) {
          setErrors(json.errors);
        } else {
          setServerError(
            json?.message ?? {
              ja: '送信中に問題が発生しました。時間をおいて再度お試しください。',
              en: 'Unable to queue check right now. Please try again shortly.',
            }
          );
        }
        setErrorPulse((n) => n + 1);
        return;
      }
      setReceived({
        referenceId: json.referenceId,
        domain: json.domain,
        email: json.email,
        checks: json.checks ?? DEFAULT_CHECKS,
      });
    } catch {
      setServerError({
        ja: '通信に失敗しました。ネットワーク環境をご確認ください。',
        en: 'Network error. Please check your connection and try again.',
      });
      setErrorPulse((n) => n + 1);
    } finally {
      setSubmitting(false);
    }
  };

  const activeErrorMessages = [
    errors.url?.[locale],
    errors.email?.[locale],
    errors._form?.[locale],
    serverError?.[locale],
  ].filter((msg): msg is string => Boolean(msg));

  return (
    <>
      <AnimatePresence mode="wait">
        {received ? (
          <motion.div
            key="received"
            id="health-check"
            data-testid="health-check-received"
            onPointerMove={handlePointerMove}
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.985 }}
            transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
            className="relative max-w-2xl rounded-2xl satin-panel spotlight-surface p-6 sm:p-8 text-left will-change-transform"
          >
            {/* Horizon progress accent */}
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.6, ease: EASE_ORBITAL }}
              style={{
                transformOrigin: 'left center',
                background:
                  'linear-gradient(90deg, #2A6BFF 0%, #269AD9 60%, rgba(245,248,253,0.6) 100%)',
              }}
              className="h-[2px] w-full mb-5 rounded-full shadow-[0_0_12px_rgba(38,154,217,0.6)]"
              aria-hidden="true"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-[#7FA6FF]">
                <motion.span
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={SPRING_SNAPPY}
                  className="inline-flex"
                >
                  <ShieldCheck className="w-5 h-5 shrink-0 text-[#22C58B]" aria-hidden="true" />
                </motion.span>
                <span className="text-xs font-medium uppercase tracking-[0.16em]">
                  CHECK RECEIVED / {locale === 'ja' ? '診断受付完了' : 'QUEUED'}
                </span>
              </div>
              <span className="font-mono-code text-xs text-[#8FA3C4]">
                REF {received.referenceId}
              </span>
            </div>

            <LocaleSwap>
              <h3 className="mt-3 font-display text-xl sm:text-2xl font-medium text-[#F5F8FD]">
                {locale === 'ja'
                  ? `${received.domain} のパッシブ診断を受け付けました`
                  : `Passive check queued for ${received.domain}`}
              </h3>
              <p
                className={`mt-2 text-sm text-[#8FA3C4] ${
                  locale === 'ja' ? 'jp-prose' : 'en-prose'
                }`}
              >
                {locale === 'ja'
                  ? `サイトに負荷をかけない公開情報点検を実施し、結果レポートを ${received.email} 宛にお送りします。`
                  : `We never fabricate instant browser scores. Our passive scanner will inspect these five items and email your report to ${received.email}.`}
              </p>
            </LocaleSwap>

            <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {received.checks.map((item, idx) => (
                <motion.li
                  key={item.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.08 + idx * 0.045,
                    duration: 0.3,
                    ease: EASE_OUT_EXPO,
                  }}
                  className="flex items-start gap-2.5 rounded-lg border border-white/10 bg-[#030916]/65 px-3.5 py-2.5 text-xs text-[#F5F8FD]"
                >
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.14 + idx * 0.045, ...SPRING_SNAPPY }}
                    className="inline-flex mt-0.5 shrink-0"
                  >
                    <Check className="w-3.5 h-3.5 text-[#22C58B]" aria-hidden="true" />
                  </motion.span>
                  <span>{item[locale]}</span>
                </motion.li>
              ))}
            </ul>

            <div className="mt-5 flex items-center justify-between gap-4 pt-4 border-t border-white/10">
              <span className="text-xs text-[#8FA3C4]">
                {locale === 'ja'
                  ? '通常1営業日以内に日本語でお届けします'
                  : 'Delivered within 1 business day'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setReceived(null);
                  setUrl('');
                  setEmail('');
                }}
                className="tap-press text-xs font-medium text-[#7FA6FF] hover:text-[#F5F8FD] transition-colors cursor-pointer"
              >
                {locale === 'ja' ? '別のサイトを診断する' : 'Check another URL'}
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            id="health-check"
            onSubmit={handleSubmit}
            onPointerMove={handlePointerMove}
            noValidate
            initial={{ opacity: 0, y: 10 }}
            animate={{
              opacity: 1,
              y: 0,
              boxShadow: highlighted
                ? '0 0 0 2px rgba(127,166,255,0.9), 0 0 0 8px rgba(42,107,255,0.18), 0 24px 60px -18px rgba(38,154,217,0.55)'
                : '0 0 0 0px rgba(127,166,255,0), 0 0 0 0px rgba(42,107,255,0), 0 0 0 0 rgba(0,0,0,0)',
            }}
            exit={{ opacity: 0, y: -8, scale: 0.985 }}
            transition={{ duration: 0.35, ease: EASE_OUT_EXPO }}
            className="relative max-w-2xl rounded-2xl satin-panel spotlight-surface p-5 sm:p-7 text-left"
          >
            {/* Subtle top horizon glint */}
            <div
              className="pointer-events-none absolute top-0 left-8 right-8 h-px"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(38,154,217,0.72) 50%, transparent 100%)',
              }}
              aria-hidden="true"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <span className="text-xs font-medium uppercase tracking-[0.16em] text-[#7FA6FF]">
                FREE HEALTH CHECK /{' '}
                <LocaleSwap as="span">
                  {locale === 'ja' ? '無料Webサイト診断' : 'PASSIVE SCAN'}
                </LocaleSwap>
              </span>
              <LocaleSwap as="span" className="text-xs text-[#8FA3C4]">
                {locale === 'ja'
                  ? '所要30秒・営業電話なし・非侵入型点検'
                  : '30 sec · Non-intrusive · Report by email'}
              </LocaleSwap>
            </div>

            {/* Honeypot anti-spam field */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="hc-company-site">Company code</label>
              <input
                id="hc-company-site"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-5">
                <label htmlFor="hc-url" className="sr-only">
                  {locale === 'ja' ? 'WebサイトURL' : 'Website URL'}
                </label>
                <input
                  id="hc-url"
                  type="url"
                  inputMode="url"
                  placeholder={locale === 'ja' ? 'https://example.co.jp' : 'https://yourcompany.com'}
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    clearFieldError('url');
                  }}
                  aria-invalid={Boolean(errors.url)}
                  aria-describedby={activeErrorMessages.length ? 'hc-form-errors' : undefined}
                  className="input-orbital-dark w-full h-11 px-3.5 rounded-lg bg-[#030916]/85 border border-white/15 text-sm text-[#F5F8FD] placeholder:text-[#8FA3C4]/70 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-4">
                <label htmlFor="hc-email" className="sr-only">
                  {locale === 'ja' ? '送信先メールアドレス' : 'Work email'}
                </label>
                <input
                  id="hc-email"
                  type="email"
                  inputMode="email"
                  placeholder={locale === 'ja' ? '連絡先メールアドレス' : 'you@company.com'}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={activeErrorMessages.length ? 'hc-form-errors' : undefined}
                  className="input-orbital-dark w-full h-11 px-3.5 rounded-lg bg-[#030916]/85 border border-white/15 text-sm text-[#F5F8FD] placeholder:text-[#8FA3C4]/70 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="tap-press horizon-shimmer w-full h-11 px-4 rounded-lg bg-[#2A6BFF] hover:bg-[#1F55D6] disabled:opacity-65 text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap group cursor-pointer shadow-[0_8px_24px_-10px_rgba(42,107,255,0.85)]"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    {submitting ? (
                      <motion.span
                        key="hc-loading"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ duration: 0.16 }}
                        className="inline-flex items-center"
                      >
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      </motion.span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5">
                        <LocaleSwap as="span">
                          {locale === 'ja' ? '無料で診断' : 'Run check'}
                        </LocaleSwap>
                        <ArrowRight
                          className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-[3px]"
                          aria-hidden="true"
                        />
                      </span>
                    )}
                  </AnimatePresence>
                </button>
              </div>
            </div>

            <AnimatedFieldError
              id="hc-form-errors"
              variant="dark"
              messages={activeErrorMessages}
              shakeKey={errorPulse}
              className="mt-1.5"
            />

            <LocaleSwap>
              <p className="mt-3.5 text-xs text-[#8FA3C4]">
                {locale === 'ja'
                  ? 'SSL設定・CMSバージョン・表示速度・管理画面露出を公開範囲のみで確認し、結果をメールでお送りします。'
                  : 'Checks SSL/TLS, CMS version, speed, mobile readiness, and exposed admin paths—delivered honestly by email.'}
              </p>
            </LocaleSwap>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Mobile thumb-zone docked CTA after scrolling past hero */}
      <AnimatePresence>
        {enableMobileDock && showMobileDock && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={SPRING_SILK}
            className="sm:hidden fixed bottom-4 inset-x-0 z-40 flex justify-center px-4 pointer-events-none will-change-transform"
          >
            <a
              href={`#${mobileDockAnchorId}`}
              onClick={(e) => {
                if (mobileDockAnchorId === 'hero-orbital-stage') {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="tap-press horizon-shimmer pointer-events-auto inline-flex items-center gap-2 px-5 h-11 rounded-full bg-[#2A6BFF] text-white text-xs font-medium shadow-[0_14px_34px_-8px_rgba(42,107,255,0.85)] border border-[#7FA6FF]/40"
            >
              <LocaleSwap as="span">
                {locale === 'ja' ? '無料Webサイト診断を依頼' : 'Free website health check'}
              </LocaleSwap>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
