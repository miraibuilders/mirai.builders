'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertOctagon,
  CheckCircle2,
  Globe,
  Languages,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { Badge, Banner, StatCard } from '@/components/admin/ui';
import { useLocale } from '@/components/providers/LocaleProvider';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import { isAdminLeadBot, useLeadBotStore } from '@/components/leadbot/LeadBotStoreProvider';
import { LEADBOT_COPY } from '@/lib/leadbot/i18n';
import { computeCountryReadiness } from '@/lib/leadbot/scoring';
import type { CountryCode } from '@/lib/leadbot/types';

export function CountrySelector({ className = '' }: { className?: string }) {
  const { state, setCountry } = useLeadBotStore();
  const { locale } = useLocale();

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <Globe className="w-3.5 h-3.5 text-[#5B6B86]" aria-hidden="true" />
      <label htmlFor="leadbot-country-select" className="text-xs font-medium text-[#4C5E7D]">
        {locale === 'ja' ? LEADBOT_COPY.countryLabel.ja : LEADBOT_COPY.countryLabel.en}
      </label>
      <select
        id="leadbot-country-select"
        aria-label="Active country"
        value={state.activeCountry}
        onChange={(e) => setCountry(e.target.value as CountryCode)}
        className="h-8 rounded-lg border border-[#C9D8F5] bg-white px-2.5 text-xs font-semibold text-[#0A1530] hover:border-[#8FB2F0] cursor-pointer"
      >
        <option value="JP">JP — Japan</option>
        <option value="DE">DE — Germany</option>
        <option value="US">US — United States</option>
      </select>
    </div>
  );
}

export function LeadBotLanguageSwitch() {
  const { locale, setLocale } = useLocale();
  return (
    <div
      role="group"
      aria-label="Lead Bot language"
      className="inline-flex items-center rounded-lg border border-[#C9D8F5] bg-white p-0.5"
    >
      <Languages className="w-3.5 h-3.5 text-[#5B6B86] mx-1.5" aria-hidden="true" />
      {(['ja', 'en'] as const).map((lang) => (
        <button
          key={lang}
          type="button"
          onClick={() => setLocale(lang)}
          className={`px-2 py-1 rounded-md text-[11px] font-semibold uppercase cursor-pointer transition-colors ${
            locale === lang
              ? 'bg-[#0A1530] text-white'
              : 'text-[#5B6B86] hover:text-[#0A1530]'
          }`}
        >
          {lang}
        </button>
      ))}
    </div>
  );
}

export function PauseBanner() {
  const { state, toggleKillSwitch } = useLeadBotStore();
  const { user } = useAdminStore();
  const { locale } = useLocale();
  const admin = isAdminLeadBot(user?.role);
  const countryState = state.countrySettings[state.activeCountry];

  if (!state.killSwitchActive && !countryState.emailBlocked) {
    return null;
  }

  return (
    <div className="space-y-2.5">
      {state.killSwitchActive && (
        <Banner
          tone="danger"
          title={locale === 'ja' ? 'グローバル緊急停止中' : 'KILL SWITCH ACTIVE'}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <AlertOctagon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {locale === 'ja'
                  ? LEADBOT_COPY.killSwitchBanner.ja
                  : LEADBOT_COPY.killSwitchBanner.en}
                {state.killSwitchReason ? ` (${state.killSwitchReason})` : ''}
              </span>
            </span>
            {admin && (
              <button
                type="button"
                onClick={() => toggleKillSwitch(false)}
                className="rounded-md border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
              >
                {locale === 'ja' ? '停止を解除' : 'Resume sending'}
              </button>
            )}
          </div>
        </Banner>
      )}

      {countryState.emailBlocked && (
        <Banner
          tone="warning"
          title={locale === 'ja' ? `${state.activeCountry} 送信ゲート待機` : `${state.activeCountry} LEGAL GATE`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {locale === 'ja'
                  ? `${state.activeCountry}: 法務レビュー承認が完了するまでメール送信はブロックされます。`
                  : `${state.activeCountry}: Email blocked until legal review`}
              </span>
            </span>
            <Link
              href="/leadbot/settings"
              className="text-xs font-semibold underline hover:text-amber-950"
            >
              {locale === 'ja' ? '法務設定を開く' : 'Review in settings'}
            </Link>
          </div>
        </Banner>
      )}
    </div>
  );
}

const READINESS_LABELS: Record<
  'sources' | 'legal' | 'sender' | 'scoring' | 'kill_switch',
  { ja: string; en: string; href: string }
> = {
  sources: { ja: 'データソース有効化', en: 'Sources enabled', href: '/leadbot/sources' },
  legal: { ja: '法務・コンプライアンスレビュー', en: 'Legal review present', href: '/leadbot/settings' },
  sender: { ja: '送信者ID / SPF / DKIM / 所在地', en: 'Sender identity complete', href: '/leadbot/settings' },
  scoring: { ja: 'スコアリング設定バージョン', en: 'Scoring config active', href: '/leadbot/settings' },
  kill_switch: { ja: 'キルスイッチ状態', en: 'Kill switch off', href: '/leadbot/settings' },
};

export function ReadinessChecklist() {
  const { state } = useLeadBotStore();
  const { locale } = useLocale();
  const countryState = state.countrySettings[state.activeCountry];
  const items = computeCountryReadiness(
    countryState,
    state.sources,
    state.scoringConfigs,
    state.killSwitchActive
  );
  const passedCount = items.filter((i) => i.passed).length;

  return (
    <section
      data-testid="readiness-checklist"
      className="rounded-2xl border border-[#D4E0F5] bg-white p-5 shadow-[0_1px_2px_rgba(10,21,48,0.03)] space-y-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#0A1530]">
            {locale === 'ja' ? LEADBOT_COPY.readinessTitle.ja : LEADBOT_COPY.readinessTitle.en} · {state.activeCountry}
          </h2>
          <p className="text-xs text-[#5B6B86]">
            {locale === 'ja'
              ? '全5項目のゲート通過で本番アウトリーチ稼働可能になります。'
              : 'All 5 compliance and configuration gates required for outbound execution.'}
          </p>
        </div>
        <Badge tone={passedCount === 5 ? 'success' : 'warning'} className="font-mono-code">
          {passedCount} / 5 ready
        </Badge>
      </div>

      <ul className="divide-y divide-[#EEF3FB]">
        {items.map((item) => {
          const meta = READINESS_LABELS[item.key];
          return (
            <li key={item.key} className="py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm">
              <div className="flex items-center gap-2.5 min-w-0">
                {item.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
                )}
                <Link href={meta.href} className="font-medium text-[#0A1530] hover:text-[#1F55D6] truncate">
                  {locale === 'ja' ? meta.ja : meta.en}
                </Link>
              </div>
              <Badge tone={item.passed ? 'success' : 'danger'} className="font-mono-code">
                {item.detail}
              </Badge>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function QueueCountCard({
  label,
  value,
  hint,
  accent = 'default',
  href,
}: {
  label: string;
  value: number | string;
  hint?: string;
  accent?: 'default' | 'brand' | 'warning' | 'success';
  href?: string;
}) {
  return <StatCard label={label} value={value} hint={hint} accent={accent} href={href} />;
}
