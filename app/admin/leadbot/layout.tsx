'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CountrySelector,
  LeadBotLanguageSwitch,
  PauseBanner,
} from '@/components/leadbot/LeadBotShellParts';
import { useLocale } from '@/components/providers/LocaleProvider';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import { canEditLeadBot, isAdminLeadBot } from '@/components/leadbot/LeadBotStoreProvider';
import { Badge } from '@/components/admin/ui';

const SUB_TABS = [
  { href: '/leadbot', ja: '概要', en: 'Overview' },
  { href: '/leadbot/discovery', ja: '探索キュー', en: 'Discovery' },
  { href: '/leadbot/review', ja: 'レビュー＆承認', en: 'Review queue' },
  { href: '/leadbot/campaigns', ja: 'キャンペーン', en: 'Campaigns' },
  { href: '/leadbot/sends', ja: '送信ログ', en: 'Send log' },
  { href: '/leadbot/sources', ja: 'ソース健全性', en: 'Sources' },
  { href: '/leadbot/settings', ja: '設定・DNC', en: 'Settings' },
];

export default function LeadBotLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { locale } = useLocale();
  const { user } = useAdminStore();

  const role = user?.role ?? 'viewer';
  const roleLabel = isAdminLeadBot(role)
    ? 'Admin · Full Governance'
    : canEditLeadBot(role)
      ? 'Editor · Review & Drafts'
      : 'Viewer · Read-only';

  return (
    <div className="space-y-5">
      {/* Persistent Lead Bot Context Bar inside AdminShell */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4E0F5] bg-white px-4 py-2.5 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
        <nav aria-label="Lead Bot sections" className="flex flex-wrap items-center gap-1">
          {SUB_TABS.map((tab) => {
            const active =
              tab.href === '/leadbot'
                ? pathname === '/leadbot'
                : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0A1530] text-white'
                    : 'text-[#4C5E7D] hover:text-[#0A1530] hover:bg-[#F1F5FC]'
                }`}
              >
                {locale === 'ja' ? tab.ja : tab.en}
              </Link>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-2.5">
          <Badge tone={isAdminLeadBot(role) ? 'brand' : canEditLeadBot(role) ? 'info' : 'neutral'}>
            {roleLabel}
          </Badge>
          <LeadBotLanguageSwitch />
          <CountrySelector />
        </div>
      </div>

      {/* Global Kill Switch & Legal Gate Banners */}
      <PauseBanner />

      {children}
    </div>
  );
}
