import type { Locale } from './i18n/types';

export interface HealthCheckInput {
  url: string;
  email: string;
  honeypot?: string;
}

export interface HealthCheckValidated {
  normalizedUrl: string;
  domain: string;
  email: string;
}

export interface ContactInput {
  name: string;
  company: string;
  email: string;
  phone?: string;
  topics: string[];
  message: string;
  preferredLanguage: Locale;
  privacyConsent: boolean;
  honeypot?: string;
}

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  errors: Record<string, { ja: string; en: string }>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeWebsiteUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      !host.includes('.') ||
      host === 'localhost' ||
      host.startsWith('127.') ||
      host.startsWith('0.')
    ) {
      return null;
    }
    return parsed.origin + (parsed.pathname === '/' ? '' : parsed.pathname);
  } catch {
    return null;
  }
}

export function validateHealthCheckInput(
  input: HealthCheckInput
): ValidationResult<HealthCheckValidated> {
  const errors: Record<string, { ja: string; en: string }> = {};

  if (input.honeypot && input.honeypot.trim().length > 0) {
    errors._form = {
      ja: '送信を処理できませんでした。',
      en: 'Unable to process submission.',
    };
    return { ok: false, errors };
  }

  const normalizedUrl = normalizeWebsiteUrl(input.url ?? '');
  if (!normalizedUrl) {
    errors.url = {
      ja: '有効なWebサイトのURL（例: https://example.co.jp）を入力してください。',
      en: 'Please enter a valid website URL (e.g., https://example.com).',
    };
  }

  const email = (input.email ?? '').trim().toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    errors.email = {
      ja: '結果をお送りする有効なメールアドレスを入力してください。',
      en: 'Please enter a valid email address to receive the report.',
    };
  }

  if (Object.keys(errors).length > 0 || !normalizedUrl) {
    return { ok: false, errors };
  }

  const domain = new URL(normalizedUrl).hostname;
  return {
    ok: true,
    data: { normalizedUrl, domain, email },
    errors: {},
  };
}

export function validateContactInput(input: ContactInput): ValidationResult<ContactInput> {
  const errors: Record<string, { ja: string; en: string }> = {};

  if (input.honeypot && input.honeypot.trim().length > 0) {
    errors._form = {
      ja: '送信を処理できませんでした。',
      en: 'Unable to process submission.',
    };
    return { ok: false, errors };
  }

  const name = (input.name ?? '').trim();
  if (name.length < 1) {
    errors.name = {
      ja: 'お名前をご入力ください。',
      en: 'Please enter your name.',
    };
  }

  const company = (input.company ?? '').trim();
  if (company.length < 1) {
    errors.company = {
      ja: '会社名または組織名をご入力ください。',
      en: 'Please enter your company or organization name.',
    };
  }

  const email = (input.email ?? '').trim().toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    errors.email = {
      ja: '有効なメールアドレスをご入力ください。',
      en: 'Please enter a valid email address.',
    };
  }

  const topics = Array.isArray(input.topics) ? input.topics.filter(Boolean) : [];
  if (topics.length === 0) {
    errors.topics = {
      ja: 'ご相談内容を1つ以上お選びください。',
      en: 'Please select at least one topic.',
    };
  }

  const message = (input.message ?? '').trim();
  if (message.length < 10) {
    errors.message = {
      ja: 'ご相談の概要を10文字以上でご入力ください。',
      en: 'Please enter at least 10 characters describing your inquiry.',
    };
  }

  if (input.privacyConsent !== true) {
    errors.privacyConsent = {
      ja: '個人情報の取り扱いに同意いただく必要があります。',
      en: 'Please agree to the privacy policy before sending.',
    };
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      name,
      company,
      email,
      phone: input.phone?.trim() || undefined,
      topics,
      message,
      preferredLanguage: input.preferredLanguage === 'en' ? 'en' : 'ja',
      privacyConsent: true,
    },
    errors: {},
  };
}

export function checkRateLimit(
  store: Map<string, number[]>,
  key: string,
  nowMs: number,
  maxRequests = 5,
  windowMs = 60_000
): { allowed: boolean; remaining: number } {
  const recent = (store.get(key) ?? []).filter((ts) => nowMs - ts < windowMs);
  if (recent.length >= maxRequests) {
    store.set(key, recent);
    return { allowed: false, remaining: 0 };
  }
  recent.push(nowMs);
  store.set(key, recent);
  return { allowed: true, remaining: maxRequests - recent.length };
}
