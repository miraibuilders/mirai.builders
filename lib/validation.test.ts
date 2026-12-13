import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeWebsiteUrl,
  validateHealthCheckInput,
  validateContactInput,
  checkRateLimit,
} from './validation';

test('normalizeWebsiteUrl normalizes scheme and rejects localhost', () => {
  assert.equal(normalizeWebsiteUrl('example.co.jp'), 'https://example.co.jp');
  assert.equal(normalizeWebsiteUrl('https://mirai.jp/about'), 'https://mirai.jp/about');
  assert.equal(normalizeWebsiteUrl('http://localhost:3000'), null);
  assert.equal(normalizeWebsiteUrl('not a domain'), null);
});

test('validateHealthCheckInput validates URL, email, and honeypot', () => {
  const valid = validateHealthCheckInput({
    url: 'kyoto-manufacturing.co.jp',
    email: 'tanaka@kyoto-manufacturing.co.jp',
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.data?.domain, 'kyoto-manufacturing.co.jp');

  const missingEmail = validateHealthCheckInput({
    url: 'https://example.jp',
    email: 'bad-email',
  });
  assert.equal(missingEmail.ok, false);
  assert.ok(missingEmail.errors.email);

  const botTriggered = validateHealthCheckInput({
    url: 'https://example.jp',
    email: 'user@example.jp',
    honeypot: 'http://spam.example',
  });
  assert.equal(botTriggered.ok, false);
});

test('validateContactInput enforces privacy consent and required fields', () => {
  const noConsent = validateContactInput({
    name: '佐藤 太郎',
    company: '株式会社サンプル',
    email: 'sato@sample.co.jp',
    topics: ['engineering'],
    message: '老朽化したPHPシステムの刷新について相談したいです。',
    preferredLanguage: 'ja',
    privacyConsent: false,
  });
  assert.equal(noConsent.ok, false);
  assert.ok(noConsent.errors.privacyConsent);

  const valid = validateContactInput({
    name: '佐藤 太郎',
    company: '株式会社サンプル',
    email: 'sato@sample.co.jp',
    topics: ['engineering', 'security'],
    message: '老朽化したPHPシステムの刷新について相談したいです。',
    preferredLanguage: 'ja',
    privacyConsent: true,
  });
  assert.equal(valid.ok, true);
  assert.equal(valid.data?.preferredLanguage, 'ja');
});

test('checkRateLimit enforces sliding window cap', () => {
  const store = new Map<string, number[]>();
  assert.equal(checkRateLimit(store, 'ip1', 1000, 2, 10_000).allowed, true);
  assert.equal(checkRateLimit(store, 'ip1', 2000, 2, 10_000).allowed, true);
  assert.equal(checkRateLimit(store, 'ip1', 3000, 2, 10_000).allowed, false);
  assert.equal(checkRateLimit(store, 'ip1', 12_000, 2, 10_000).allowed, true);
});
