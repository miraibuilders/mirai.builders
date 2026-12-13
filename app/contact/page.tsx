'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { SiteHeader } from '@/components/chrome/SiteHeader';
import { SiteFooter } from '@/components/chrome/SiteFooter';
import { PageMasthead } from '@/components/sections/PageMasthead';
import { LocaleSwap } from '@/components/brand/LocaleSwap';
import { AnimatedFieldError } from '@/components/brand/AnimatedFieldError';
import { useLocale } from '@/components/providers/LocaleProvider';
import { validateContactInput } from '@/lib/validation';
import { RESPONSE_COMMITMENT } from '@/lib/config/team';
import { getTokyoTimeInfo, type TokyoTimeInfo } from '@/lib/sun-time';
import { EASE_ORBITAL, EASE_OUT_EXPO, SPRING_SNAPPY } from '@/lib/motion';

const TOPIC_OPTIONS = [
  { id: 'engineering', ja: 'システム刷新・開発', en: 'Engineering' },
  { id: 'security', ja: '脆弱性診断・セキュリティ', en: 'Security' },
  { id: 'ai', ja: '業務AI連携', en: 'AI' },
  { id: 'web', ja: 'Web・ECサイト構築', en: 'Web' },
  { id: 'other', ja: 'その他・NDA相談', en: 'Other' },
];

export default function ContactPage() {
  const { locale } = useLocale();
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [topics, setTopics] = useState<string[]>(['engineering']);
  const [message, setMessage] = useState('');
  const [preferredLanguageOverride, setPreferredLanguageOverride] = useState<'ja' | 'en' | null>(null);
  const preferredLanguage = preferredLanguageOverride ?? locale;
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, { ja: string; en: string }>>({});
  const [errorPulse, setErrorPulse] = useState(0);
  const [serverError, setServerError] = useState<{ ja: string; en: string } | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<string | null>(null);
  const [tokyoInfo, setTokyoInfo] = useState<TokyoTimeInfo | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const topicParam = params.get('topic');
      if (topicParam === 'security' || topicParam === 'engineering' || topicParam === 'other') {
        setTopics([topicParam]);
      } else if (topicParam === 'ai-web') {
        setTopics(['ai', 'web']);
      }
      setTokyoInfo(getTokyoTimeInfo(new Date()));
    }, 0);
    const id = window.setInterval(() => setTokyoInfo(getTokyoTimeInfo(new Date())), 30_000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(id);
    };
  }, []);

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (serverError) setServerError(null);
  };

  const toggleTopic = (id: string) => {
    setTopics((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    clearError('topics');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const validation = validateContactInput({
      name,
      company,
      email,
      phone,
      topics,
      message,
      preferredLanguage,
      privacyConsent,
      honeypot,
    });

    if (!validation.ok) {
      setErrors(validation.errors);
      setErrorPulse((n) => n + 1);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          company,
          email,
          phone,
          topics,
          message,
          preferredLanguage,
          privacyConsent,
          honeypot,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json?.errors) {
          setErrors(json.errors);
        } else {
          setServerError(
            json?.message ?? {
              ja: '送信に失敗しました。時間をおいて再度お試しください。',
              en: 'Failed to submit inquiry. Please try again shortly.',
            }
          );
        }
        setErrorPulse((n) => n + 1);
        return;
      }
      setSubmittedTicket(json.ticketId);
    } catch {
      setServerError({
        ja: 'ネットワークエラーが発生しました。接続をご確認のうえ再度お試しください。',
        en: 'Network error. Please check your connection and try again.',
      });
      setErrorPulse((n) => n + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main>
        <PageMasthead
          kickerEn="CONTACT"
          kickerJa="お問い合わせ"
          jaPrefix="まずは、"
          jaBlue="日本語で気軽"
          jaSuffix="にご相談ください。"
          enPrefix="Start a calm conversation in "
          enBlue="Japanese or English"
          enSuffix="."
          subtitle={{
            ja: '設計書がない段階のご相談や、秘密保持契約（NDA）締結前の概要確認も歓迎しています。東京側の担当者が直接お返事いたします。',
            en: 'Questions before a formal RFP or NDA are welcome. Our Tokyo lead replies directly in Japanese or English.',
          }}
        />

        <section
          data-hour="day"
          className="bg-[#F5F8FD] text-[#0A1530] py-20 sm:py-28 px-5 sm:px-10 lg:px-16"
        >
          <div className="mx-auto max-w-[1200px] grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Left column: Tokyo live time & response expectations */}
            <div className="lg:col-span-4 space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                className="rounded-2xl paper-card p-6 space-y-4"
              >
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#1F55D6]">
                  TOKYO DESK /{' '}
                  <LocaleSwap as="span">
                    {locale === 'ja' ? '東京窓口' : 'RESPONSE TIME'}
                  </LocaleSwap>
                </p>
                <div className="font-mono-code text-2xl font-medium text-[#0A1530] tabular-nums">
                  {tokyoInfo ? tokyoInfo.timeString : '--:-- JST'}
                </div>
                <p className="text-xs font-mono-code text-[#5B6B86]">
                  {locale === 'ja' ? '次の日の出' : 'Next Tokyo sunrise'}:{' '}
                  {tokyoInfo ? tokyoInfo.nextSunriseString : '--:-- JST'}
                </p>
                <p className="pt-3 border-t border-[#C9D8F5] text-sm text-[#0A1530]">
                  <LocaleSwap as="span">{RESPONSE_COMMITMENT[locale]}</LocaleSwap>
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08, ease: EASE_OUT_EXPO }}
                className="rounded-2xl paper-card p-6 space-y-2.5 text-sm text-[#5B6B86]"
              >
                <LocaleSwap>
                  <h2 className="font-display text-base font-medium text-[#0A1530]">
                    {locale === 'ja' ? 'ご相談時のご案内' : 'Before you write'}
                  </h2>
                  <p className={`mt-2 whitespace-pre-line ${locale === 'ja' ? 'jp-prose' : 'en-prose'}`}>
                    {locale === 'ja'
                      ? '・技術仕様がまとまっていなくても問題ありません。\n・初回打合せは30分程度のオンライン面談で承ります。\n・ご要望に応じて日本法準拠のNDAを締結します。'
                      : '· You do not need finished specs to reach out.\n· Initial calls are a focused 30-minute video check-in.\n· Mutual Japanese/English NDAs available on request.'}
                  </p>
                </LocaleSwap>
              </motion.div>
            </div>

            {/* Right column: Contact Form */}
            <div className="lg:col-span-8">
              <AnimatePresence mode="wait">
                {submittedTicket ? (
                  <motion.div
                    key="confirmed"
                    initial={{ opacity: 0, y: 14, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.985 }}
                    transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
                    data-testid="contact-confirmation"
                    className="relative overflow-hidden rounded-2xl paper-card p-8 sm:p-10 space-y-5"
                  >
                    <motion.div
                      aria-hidden="true"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.6, ease: EASE_ORBITAL }}
                      style={{ transformOrigin: 'left center' }}
                      className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-[#2A6BFF] via-[#269AD9] to-[#22C58B]"
                    />
                    <div className="flex items-center gap-3 text-[#22C58B]">
                      <motion.span
                        initial={{ scale: 0.45, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={SPRING_SNAPPY}
                        className="inline-flex"
                      >
                        <CheckCircle2 className="w-6 h-6 shrink-0" aria-hidden="true" />
                      </motion.span>
                      <span className="text-xs font-mono-code uppercase tracking-[0.16em] text-[#1F55D6]">
                        RECEIVED · {submittedTicket}
                      </span>
                    </div>
                    <LocaleSwap>
                      <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0A1530]">
                        {locale === 'ja'
                          ? 'お問い合わせを受け付けました。'
                          : 'Thank you—your inquiry has been received.'}
                      </h2>
                      <p
                        className={`mt-3 text-sm sm:text-base text-[#5B6B86] ${
                          locale === 'ja' ? 'jp-prose' : 'en-prose'
                        }`}
                      >
                        {locale === 'ja'
                          ? `${company} ${name} 様。内容を確認のうえ、東京窓口よりご指定のメールアドレス宛にご連絡いたします。`
                          : `Thank you, ${name} (${company}). Our team will review your note and reply to ${email} within our JST response window.`}
                      </p>
                    </LocaleSwap>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedTicket(null);
                        setMessage('');
                      }}
                      className="tap-press inline-flex items-center text-sm font-medium text-[#1F55D6] hover:underline cursor-pointer"
                    >
                      {locale === 'ja' ? '新しいお問い合わせを送る' : 'Send another message'}
                    </button>
                  </motion.div>
                ) : (
                  <motion.form
                    key="form"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8, scale: 0.985 }}
                    transition={{ duration: 0.3, ease: EASE_OUT_EXPO }}
                    onSubmit={handleSubmit}
                    noValidate
                    className="rounded-2xl paper-card p-6 sm:p-10 space-y-6"
                  >
                    {/* Honeypot */}
                    <div className="sr-only" aria-hidden="true">
                      <label htmlFor="contact-hp">Fax number</label>
                      <input
                        id="contact-hp"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        value={honeypot}
                        onChange={(e) => setHoneypot(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="contact-name"
                          className="block text-sm font-medium text-[#0A1530] mb-1.5"
                        >
                          {locale === 'ja' ? 'お名前 *' : 'Your name *'}
                        </label>
                        <input
                          id="contact-name"
                          type="text"
                          required
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            clearError('name');
                          }}
                          placeholder={locale === 'ja' ? '佐藤 太郎' : 'Taro Sato'}
                          aria-invalid={Boolean(errors.name)}
                          className="input-orbital-light w-full h-11 px-3.5 rounded-lg border border-[#C9D8F5] bg-[#F5F8FD]/50 text-sm text-[#0A1530] focus:outline-none"
                        />
                        <AnimatedFieldError
                          message={errors.name?.[locale]}
                          shakeKey={errorPulse}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="contact-company"
                          className="block text-sm font-medium text-[#0A1530] mb-1.5"
                        >
                          {locale === 'ja' ? '貴社名・組織名 *' : 'Company / Organization *'}
                        </label>
                        <input
                          id="contact-company"
                          type="text"
                          required
                          value={company}
                          onChange={(e) => {
                            setCompany(e.target.value);
                            clearError('company');
                          }}
                          placeholder={
                            locale === 'ja' ? '株式会社〇〇商事' : 'Example Trading Co., Ltd.'
                          }
                          aria-invalid={Boolean(errors.company)}
                          className="input-orbital-light w-full h-11 px-3.5 rounded-lg border border-[#C9D8F5] bg-[#F5F8FD]/50 text-sm text-[#0A1530] focus:outline-none"
                        />
                        <AnimatedFieldError
                          message={errors.company?.[locale]}
                          shakeKey={errorPulse}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div>
                        <label
                          htmlFor="contact-email"
                          className="block text-sm font-medium text-[#0A1530] mb-1.5"
                        >
                          {locale === 'ja' ? 'メールアドレス *' : 'Work email *'}
                        </label>
                        <input
                          id="contact-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            clearError('email');
                          }}
                          placeholder="name@company.co.jp"
                          aria-invalid={Boolean(errors.email)}
                          className="input-orbital-light w-full h-11 px-3.5 rounded-lg border border-[#C9D8F5] bg-[#F5F8FD]/50 text-sm text-[#0A1530] focus:outline-none"
                        />
                        <AnimatedFieldError
                          message={errors.email?.[locale]}
                          shakeKey={errorPulse}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="contact-phone"
                          className="block text-sm font-medium text-[#0A1530] mb-1.5"
                        >
                          {locale === 'ja' ? 'お電話番号（任意）' : 'Phone (optional)'}
                        </label>
                        <input
                          id="contact-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="03-0000-0000"
                          className="input-orbital-light w-full h-11 px-3.5 rounded-lg border border-[#C9D8F5] bg-[#F5F8FD]/50 text-sm text-[#0A1530] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Topic Chips (interactive multi-select controls) */}
                    <div>
                      <span className="block text-sm font-medium text-[#0A1530] mb-2">
                        {locale === 'ja'
                          ? 'ご相談のテーマ（複数選択可） *'
                          : 'Topics (select all that apply) *'}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {TOPIC_OPTIONS.map((topic) => {
                          const active = topics.includes(topic.id);
                          return (
                            <motion.button
                              key={topic.id}
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              onClick={() => toggleTopic(topic.id)}
                              aria-pressed={active}
                              className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors duration-200 cursor-pointer ${
                                active
                                  ? 'bg-[#2A6BFF] border-[#2A6BFF] text-white shadow-[0_6px_16px_-8px_rgba(42,107,255,0.8)]'
                                  : 'bg-[#F5F8FD] border-[#C9D8F5] text-[#0A1530] hover:border-[#2A6BFF]'
                              }`}
                            >
                              {topic[locale]}
                            </motion.button>
                          );
                        })}
                      </div>
                      <AnimatedFieldError
                        message={errors.topics?.[locale]}
                        shakeKey={errorPulse}
                      />
                    </div>

                    {/* Preferred Language */}
                    <div>
                      <span className="block text-sm font-medium text-[#0A1530] mb-2">
                        {locale === 'ja' ? 'ご希望の連絡言語' : 'Preferred reply language'}
                      </span>
                      <div className="inline-flex rounded-lg border border-[#C9D8F5] p-1 bg-[#F5F8FD]">
                        {(
                          [
                            { id: 'ja', label: '日本語' },
                            { id: 'en', label: 'English' },
                          ] as const
                        ).map((langOpt) => {
                          const active = preferredLanguage === langOpt.id;
                          return (
                            <button
                              key={langOpt.id}
                              type="button"
                              onClick={() => setPreferredLanguageOverride(langOpt.id)}
                              aria-pressed={active}
                              className={`tap-press relative min-h-[36px] px-4 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                active ? 'text-[#0A1530]' : 'text-[#5B6B86] hover:text-[#0A1530]'
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="contact-lang-pill"
                                  transition={SPRING_SNAPPY}
                                  className="absolute inset-0 rounded-md bg-white shadow-sm z-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="relative z-10">{langOpt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Message */}
                    <div>
                      <label
                        htmlFor="contact-message"
                        className="block text-sm font-medium text-[#0A1530] mb-1.5"
                      >
                        {locale === 'ja' ? 'ご相談内容 *' : 'How can we help? *'}
                      </label>
                      <textarea
                        id="contact-message"
                        rows={5}
                        required
                        value={message}
                        onChange={(e) => {
                          setMessage(e.target.value);
                          clearError('message');
                        }}
                        placeholder={
                          locale === 'ja'
                            ? '現在お使いのシステムの状況や、お困りの点をご記入ください。'
                            : 'Share a brief summary of your current system, timeline, or security question.'
                        }
                        aria-invalid={Boolean(errors.message)}
                        className="input-orbital-light w-full p-3.5 rounded-lg border border-[#C9D8F5] bg-[#F5F8FD]/50 text-sm text-[#0A1530] focus:outline-none"
                      />
                      <AnimatedFieldError
                        message={errors.message?.[locale]}
                        shakeKey={errorPulse}
                      />
                    </div>

                    {/* Privacy Consent (Japanese convention) */}
                    <div>
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          id="contact-privacy"
                          type="checkbox"
                          checked={privacyConsent}
                          onChange={(e) => {
                            setPrivacyConsent(e.target.checked);
                            clearError('privacyConsent');
                          }}
                          aria-invalid={Boolean(errors.privacyConsent)}
                          className="mt-1 w-4 h-4 rounded border-[#C9D8F5] text-[#2A6BFF] accent-[#2A6BFF] transition-transform active:scale-90"
                        />
                        <span className="text-xs sm:text-sm text-[#5B6B86]">
                          {locale === 'ja' ? (
                            <>
                              <Link
                                href="/privacy"
                                className="text-[#1F55D6] underline underline-offset-4"
                              >
                                プライバシーポリシー
                              </Link>
                              に同意のうえ送信します。*
                            </>
                          ) : (
                            <>
                              I agree to the{' '}
                              <Link
                                href="/privacy"
                                className="text-[#1F55D6] underline underline-offset-4"
                              >
                                Privacy Policy
                              </Link>{' '}
                              for handling this inquiry. *
                            </>
                          )}
                        </span>
                      </label>
                      <AnimatedFieldError
                        message={errors.privacyConsent?.[locale]}
                        shakeKey={errorPulse}
                      />
                    </div>

                    <AnimatedFieldError
                      message={serverError?.[locale]}
                      shakeKey={errorPulse}
                    />

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="tap-press horizon-shimmer inline-flex items-center justify-center gap-2 min-h-[46px] min-w-[180px] px-6 rounded-lg bg-[#2A6BFF] hover:bg-[#1F55D6] disabled:opacity-65 text-white text-sm font-medium group cursor-pointer shadow-[0_10px_28px_-12px_rgba(42,107,255,0.85)]"
                      >
                        <AnimatePresence mode="wait" initial={false}>
                          {submitting ? (
                            <motion.span
                              key="contact-loading"
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.8 }}
                              transition={{ duration: 0.16 }}
                              className="inline-flex items-center"
                            >
                              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                            </motion.span>
                          ) : (
                            <motion.span
                              key={`contact-label-${locale}`}
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                              className="inline-flex items-center gap-2"
                            >
                              <span>
                                {locale === 'ja' ? 'この内容で送信する' : 'Send inquiry'}
                              </span>
                              <ArrowRight
                                className="w-4 h-4 transition-transform group-hover:translate-x-[3px]"
                                aria-hidden="true"
                              />
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter hideDawnCta />
    </div>
  );
}
