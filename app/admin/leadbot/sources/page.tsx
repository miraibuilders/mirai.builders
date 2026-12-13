'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  Pause,
  Play,
  Radar,
} from 'lucide-react';
import {
  Badge,
  Banner,
  Button,
  Modal,
  PageHeader,
  SectionHeader,
} from '@/components/admin/ui';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import { useLocale } from '@/components/providers/LocaleProvider';
import {
  canEditLeadBot,
  isAdminLeadBot,
  useLeadBotStore,
} from '@/components/leadbot/LeadBotStoreProvider';
import { EmptyState, StatusBadge } from '@/components/leadbot/kit';
import { LEADBOT_COPY } from '@/lib/leadbot/i18n';
import type { LeadBotSource } from '@/lib/leadbot/types';

export default function SourceHealthPage() {
  const { locale } = useLocale();
  const { user } = useAdminStore();
  const {
    state,
    approveSourceTerms,
    toggleSourceEnabled,
    triggerSourceRun,
  } = useLeadBotStore();

  const admin = isAdminLeadBot(user?.role);
  const editable = canEditLeadBot(user?.role);
  const [termsModalSource, setTermsModalSource] = useState<LeadBotSource | null>(null);

  const sources = useMemo(
    () => state.sources.filter((s) => s.country === state.activeCountry),
    [state.sources, state.activeCountry]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${locale === 'ja' ? LEADBOT_COPY.sourcesTitle.ja : LEADBOT_COPY.sourcesTitle.en} (${state.activeCountry})`}
        description={locale === 'ja' ? LEADBOT_COPY.sourcesDesc.ja : LEADBOT_COPY.sourcesDesc.en}
      />

      {!admin && (
        <Banner tone="info">
          Terms approval and source activation controls require Admin privileges.
        </Banner>
      )}

      {sources.length === 0 ? (
        <EmptyState
          title="No sources registered"
          description={`No discovery adapters configured for ${state.activeCountry}.`}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {sources.map((src) => {
            const quotaPct = Math.min(
              100,
              Math.round((src.quotaUsed / Math.max(1, src.quotaLimit)) * 100)
            );
            return (
              <article
                key={src.id}
                data-testid={`source-card-${src.id}`}
                className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(10,21,48,0.03)]"
              >
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-[#0A1530]">{src.name}</h2>
                      <StatusBadge status={src.enabled ? 'active' : 'paused'} label={src.enabled ? 'enabled' : 'disabled'} />
                      <StatusBadge status={src.circuitState} label={`circuit: ${src.circuitState}`} />
                    </div>
                    <p className="text-xs text-[#5B6B86] mt-0.5">
                      Kind: {src.kind} · Licence: {src.licence}
                    </p>
                  </div>

                  {/* Green "last run: just now" badge */}
                  <Badge tone={src.lastRunAt === 'just now' ? 'success' : 'neutral'}>
                    <Radar className="w-3 h-3" aria-hidden="true" />
                    <span>last run: {src.lastRunAt ?? 'never'}</span>
                  </Badge>
                </div>

                {/* Terms status warning */}
                {(!src.termsApproved || src.termsChanged) && (
                  <Banner tone="warning" title="Terms snapshot review required">
                    Version {src.termsVersion} ({src.termsAgeDays}d old)
                    {src.termsChanged ? ' — Terms changed flag detected.' : ''}
                  </Banner>
                )}

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="rounded-xl border border-[#E5EEFB] bg-[#F8FAFE] p-2.5">
                    <p className="text-[10px] uppercase text-[#5B6B86] font-semibold">7d success</p>
                    <p className="font-mono-code text-sm font-semibold text-emerald-700">
                      {src.sevenDaySuccessRate}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E5EEFB] bg-[#F8FAFE] p-2.5">
                    <p className="text-[10px] uppercase text-[#5B6B86] font-semibold">New / Upd</p>
                    <p className="font-mono-code text-sm font-semibold text-[#0A1530]">
                      +{src.newCount} / ~{src.updatedCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E5EEFB] bg-[#F8FAFE] p-2.5">
                    <p className="text-[10px] uppercase text-[#5B6B86] font-semibold">Freshness</p>
                    <p className="font-mono-code text-sm font-semibold text-[#0A1530]">
                      {src.freshnessDays}d avg
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E5EEFB] bg-[#F8FAFE] p-2.5">
                    <p className="text-[10px] uppercase text-[#5B6B86] font-semibold">Terms age</p>
                    <p className="font-mono-code text-sm font-semibold text-[#0A1530]">
                      {src.termsAgeDays}d
                    </p>
                  </div>
                </div>

                {/* Quota bar & error classes */}
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#5B6B86]">Daily quota used</span>
                    <span className="font-mono-code font-medium text-[#0A1530]">
                      {src.quotaUsed} / {src.quotaLimit} ({quotaPct}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#EAF1FC] overflow-hidden">
                    <div className="h-full rounded-full bg-[#2A6BFF]" style={{ width: `${quotaPct}%` }} />
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-[#5B6B86]">
                    <span>Errors:</span>
                    {Object.entries(src.errorClassCounts).map(([cls, count]) => (
                      <span key={cls} className="font-mono-code">
                        {cls}={count}
                      </span>
                    ))}
                  </div>
                </div>

                {/* CoverageProbeView */}
                <div className="rounded-xl border border-[#E5EEFB] p-3 space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B6B86]">
                    Coverage probe
                  </p>
                  <div className="space-y-1.5">
                    {src.coverageProbe.map((cp) => {
                      const covPct = Math.round(
                        (cp.capturedCount / Math.max(1, cp.estimatedTotal)) * 100
                      );
                      return (
                        <div key={cp.region} className="flex items-center justify-between text-xs">
                          <span className="text-[#0A1530] font-medium">{cp.region}</span>
                          <span className="font-mono-code text-[#4C5E7D]">
                            {cp.capturedCount} / {cp.estimatedTotal} ({covPct}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Controls */}
                <div className="pt-2 border-t border-[#EEF3FB] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setTermsModalSource(src)}
                    >
                      <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Review terms</span>
                    </Button>

                    {admin && (
                      <Button
                        size="sm"
                        variant={src.enabled ? 'secondary' : 'primary'}
                        disabled={!src.termsApproved}
                        onClick={() => toggleSourceEnabled(src.id, !src.enabled)}
                      >
                        {src.enabled ? (
                          <>
                            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Enable</span>
                          </>
                        )}
                      </Button>
                    )}
                  </div>

                  {editable && (
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={!src.enabled}
                      onClick={() =>
                        triggerSourceRun(
                          src.id,
                          src.coverageProbe[0]?.region || 'Tokyo (関東)',
                          'manufacturing'
                        )
                      }
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Run now</span>
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* TermsReviewModal */}
      <Modal
        open={Boolean(termsModalSource)}
        onClose={() => setTermsModalSource(null)}
        title={termsModalSource ? `Terms snapshot — ${termsModalSource.name}` : ''}
        description={
          termsModalSource
            ? `Version ${termsModalSource.termsVersion} · Licence ${termsModalSource.licence}`
            : ''
        }
        footer={
          termsModalSource ? (
            <>
              <Button variant="secondary" onClick={() => setTermsModalSource(null)}>
                Close
              </Button>
              {admin && (
                <Button
                  variant="primary"
                  onClick={() => {
                    approveSourceTerms(termsModalSource.id);
                    setTermsModalSource(null);
                  }}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Approve terms snapshot</span>
                </Button>
              )}
            </>
          ) : undefined
        }
      >
        {termsModalSource && (
          <div className="space-y-3 text-xs sm:text-sm text-[#2B3D5E]">
            <p>
              {locale === 'ja'
                ? termsModalSource.termsSummary.ja
                : termsModalSource.termsSummary.en}
            </p>
            {termsModalSource.termsChanged && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 flex items-start gap-2 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Upstream terms snapshot changed since last approval. Admin sign-off resets the terms-changed alert.
                </span>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
