'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, Plus, Radar, ShieldCheck } from 'lucide-react';
import { ButtonLink, PageHeader, SectionHeader } from '@/components/admin/ui';
import { useLocale } from '@/components/providers/LocaleProvider';
import { canEditLeadBot, useLeadBotStore } from '@/components/leadbot/LeadBotStoreProvider';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import { QueueCountCard, ReadinessChecklist } from '@/components/leadbot/LeadBotShellParts';
import { StatusBadge, TierBadge } from '@/components/leadbot/kit';
import { LEADBOT_COPY } from '@/lib/leadbot/i18n';

export default function LeadBotOverviewPage() {
  const { locale } = useLocale();
  const { user } = useAdminStore();
  const { state } = useLeadBotStore();

  const editable = canEditLeadBot(user?.role);
  const country = state.activeCountry;

  const counts = useMemo(() => {
    const prospects = state.prospects.filter((p) => p.country === country);
    const messages = state.messages.filter((m) => m.country === country);
    const sources = state.sources.filter((s) => s.country === country);
    return {
      discovery: prospects.filter((p) => p.status === 'discovered').length,
      review: prospects.filter((p) => p.status === 'in_review' || p.status === 'discovered').length,
      provisionalA: prospects.filter((p) => p.tier === 'A' && p.provisional).length,
      pendingSends: messages.filter((m) => m.status === 'pending_review').length,
      scheduledOrSent: messages.filter((m) => m.status === 'scheduled' || m.status === 'sent').length,
      enabledSources: sources.filter((s) => s.enabled).length,
      privacyOpen: state.privacyRequests.filter((r) => r.country === country && r.status !== 'completed').length,
    };
  }, [country, state.messages, state.privacyRequests, state.prospects, state.sources]);

  const topReviewCandidates = useMemo(() => {
    return state.prospects
      .filter((p) => p.country === country && (p.status === 'in_review' || p.status === 'discovered'))
      .sort((a, b) => b.sortKey - a.sortKey)
      .slice(0, 5);
  }, [country, state.prospects]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${locale === 'ja' ? LEADBOT_COPY.overviewTitle.ja : LEADBOT_COPY.overviewTitle.en} (${country})`}
        description={locale === 'ja' ? LEADBOT_COPY.overviewDesc.ja : LEADBOT_COPY.overviewDesc.en}
        actions={
          <>
            <ButtonLink href="/leadbot/review" variant="secondary">
              {locale === 'ja' ? 'レビューキューを開く' : 'Open review queue'}
            </ButtonLink>
            {editable && (
              <ButtonLink href="/leadbot/campaigns/new" variant="primary">
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{locale === 'ja' ? '新規キャンペーン' : 'New campaign'}</span>
              </ButtonLink>
            )}
          </>
        }
      />

      {/* Queue Count Tiles */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <QueueCountCard
          label={locale === 'ja' ? '新規検出' : 'Discovery'}
          value={counts.discovery}
          href="/leadbot/discovery"
          hint={locale === 'ja' ? '要トリアージ' : 'Newly synced'}
        />
        <QueueCountCard
          label={locale === 'ja' ? 'レビュー待ち' : 'Review queue'}
          value={counts.review}
          href="/leadbot/review"
          accent="brand"
          hint={`${counts.provisionalA} A? provisional`}
        />
        <QueueCountCard
          label={locale === 'ja' ? '承認待ち送信' : 'Pending sends'}
          value={counts.pendingSends}
          href="/leadbot/sends"
          accent={counts.pendingSends > 0 ? 'warning' : 'success'}
        />
        <QueueCountCard
          label={locale === 'ja' ? '予定・送信済' : 'Scheduled / Sent'}
          value={counts.scheduledOrSent}
          href="/leadbot/sends"
          accent="success"
        />
        <QueueCountCard
          label={locale === 'ja' ? '稼働ソース' : 'Active sources'}
          value={counts.enabledSources}
          href="/leadbot/sources"
        />
        <QueueCountCard
          label={locale === 'ja' ? 'プライバシー請求' : 'Privacy queue'}
          value={counts.privacyOpen}
          href="/leadbot/settings"
          accent={counts.privacyOpen > 0 ? 'warning' : 'default'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          <ReadinessChecklist />
        </div>

        <section className="lg:col-span-7 rounded-2xl border border-[#D4E0F5] bg-white p-5 shadow-[0_1px_2px_rgba(10,21,48,0.03)] space-y-4">
          <SectionHeader
            title={locale === 'ja' ? '優先レビュー候補（上位順）' : 'Top review queue priorities'}
            description={
              locale === 'ja'
                ? 'VerifyレーンおよびTier A/B候補をクリックして詳細を確認できます。'
                : 'Priority sorted by lane boost and score.'
            }
            actions={
              <Link
                href="/leadbot/review"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F55D6] hover:underline"
              >
                <span>{locale === 'ja' ? 'すべて確認' : 'Review all'}</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            }
          />

          {topReviewCandidates.length === 0 ? (
            <p className="text-xs text-[#5B6B86] py-6 text-center">
              {locale === 'ja' ? '現在この国にレビュー待ち候補はありません。' : 'No review candidates in this country right now.'}
            </p>
          ) : (
            <div className="divide-y divide-[#EEF3FB]">
              {topReviewCandidates.map((p) => (
                <Link
                  key={p.id}
                  href={`/leadbot/prospects/${p.id}`}
                  className="flex items-center justify-between gap-3 py-3 hover:bg-[#F7FAFF] px-2 -mx-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <TierBadge tier={p.tier} provisional={p.provisional} />
                      <span className="font-semibold text-sm text-[#0A1530] truncate">
                        {p.businessName}
                      </span>
                      <StatusBadge status={p.lane} />
                    </div>
                    <p className="text-xs text-[#5B6B86] mt-0.5 truncate">
                      {p.region} · {p.segment} · {p.sourceName}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-code text-sm font-semibold text-[#0A1530] tabular-nums">
                      {p.score}
                    </p>
                    <p className="text-[10px] text-[#7A8BA8]">{p.websiteStatus}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-[#E9F0FA] flex flex-wrap gap-3 text-xs">
            <Link
              href="/leadbot/sources"
              className="inline-flex items-center gap-1.5 font-medium text-[#3B4E6E] hover:text-[#1F55D6]"
            >
              <Radar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{locale === 'ja' ? 'データソース状況' : 'Manage sources'}</span>
            </Link>
            <Link
              href="/privacy/leadbot"
              className="inline-flex items-center gap-1.5 font-medium text-[#3B4E6E] hover:text-[#1F55D6]"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{locale === 'ja' ? '公開プライバシー方針 (/privacy/leadbot)' : 'Public privacy notice'}</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
