'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { Pause, Play, Plus } from 'lucide-react';
import {
  Button,
  ButtonLink,
  PageHeader,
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

export default function CampaignsPage() {
  const { locale } = useLocale();
  const { user } = useAdminStore();
  const { state, toggleCampaignStatus } = useLeadBotStore();

  const editable = canEditLeadBot(user?.role);
  const admin = isAdminLeadBot(user?.role);

  const countryCampaigns = useMemo(
    () => state.campaigns.filter((c) => c.country === state.activeCountry),
    [state.campaigns, state.activeCountry]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${locale === 'ja' ? LEADBOT_COPY.campaignsTitle.ja : LEADBOT_COPY.campaignsTitle.en} (${state.activeCountry})`}
        description={locale === 'ja' ? LEADBOT_COPY.campaignsDesc.ja : LEADBOT_COPY.campaignsDesc.en}
        actions={
          editable ? (
            <ButtonLink href="/leadbot/campaigns/new" variant="primary">
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New campaign</span>
            </ButtonLink>
          ) : undefined
        }
      />

      {countryCampaigns.length === 0 ? (
        <EmptyState
          title="No campaigns configured"
          description={`Create a sequence for ${state.activeCountry} with verified sender identity and opt-out footers.`}
          action={
            editable ? (
              <ButtonLink href="/leadbot/campaigns/new" variant="primary">
                Launch wizard
              </ButtonLink>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {countryCampaigns.map((cmp) => (
            <article
              key={cmp.id}
              className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-3 shadow-[0_1px_2px_rgba(10,21,48,0.03)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`/leadbot/campaigns/${cmp.id}`}
                    className="font-semibold text-base text-[#0A1530] hover:text-[#1F55D6] truncate block"
                  >
                    {cmp.name}
                  </Link>
                  <p className="text-xs text-[#5B6B86] mt-0.5">
                    Min tier {cmp.filters.minTier} · {cmp.steps.length} steps · Cap {cmp.dailyCap}/day ({cmp.sendWindowStart}–{cmp.sendWindowEnd})
                  </p>
                </div>
                <StatusBadge status={cmp.status} />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EEF3FB] text-xs text-[#4C5E7D]">
                <span>
                  Enrolled: <strong className="text-[#0A1530]">{cmp.enrolledCount}</strong> · Sender:{' '}
                  <span className="font-mono-code">{cmp.senderEmail}</span>
                </span>
                <div className="flex items-center gap-2">
                  <ButtonLink href={`/leadbot/campaigns/${cmp.id}`} size="sm" variant="secondary">
                    Inspect / edit
                  </ButtonLink>
                  {admin && (
                    <Button
                      size="sm"
                      variant={cmp.status === 'active' ? 'secondary' : 'primary'}
                      onClick={() => toggleCampaignStatus(cmp.id)}
                    >
                      {cmp.status === 'active' ? (
                        <>
                          <Pause className="w-3 h-3" aria-hidden="true" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3" aria-hidden="true" />
                          <span>Activate</span>
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
