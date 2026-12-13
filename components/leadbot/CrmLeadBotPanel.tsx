'use client';

import React from 'react';
import Link from 'next/link';
import { Bot, ExternalLink } from 'lucide-react';
import { Badge, SectionHeader } from '@/components/admin/ui';
import { useLocale } from '@/components/providers/LocaleProvider';
import { useLeadBotStore } from '@/components/leadbot/LeadBotStoreProvider';
import {
  ConfidenceChip,
  DecayIndicator,
  ReasonChip,
  TierBadge,
} from '@/components/leadbot/kit';

export function CrmLeadBotPanel({ leadId, companyName }: { leadId: string; companyName: string }) {
  const { state } = useLeadBotStore();
  const { locale } = useLocale();

  const prospect = state.prospects.find(
    (p) => p.crmLeadId === leadId || p.businessName === companyName
  );

  if (!prospect) {
    return (
      <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-[#5B6B86]">
          <Bot className="w-3.5 h-3.5 text-[#2A6BFF]" aria-hidden="true" />
          <span>Lead Bot</span>
        </div>
        <p className="text-xs text-[#5B6B86]">
          Created manually in CRM — no automated Lead Bot provenance record linked yet.
        </p>
      </section>
    );
  }

  return (
    <section
      data-testid="crm-leadbot-panel"
      className="rounded-2xl border border-[#2A6BFF]/30 bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(10,21,48,0.03)]"
    >
      <SectionHeader
        title="Lead Bot"
        description={`${prospect.country} · ${prospect.sourceName}`}
        actions={
          <Link
            href={`/leadbot/prospects/${prospect.id}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F55D6] hover:underline"
          >
            <span>Open Lead Bot profile</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <TierBadge tier={prospect.tier} provisional={prospect.provisional} />
        <ConfidenceChip value={prospect.confidence} />
        <Badge tone="neutral" className="font-mono-code">
          Score {prospect.score}/100
        </Badge>
      </div>

      {/* Dimension breakdown */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {(['fit', 'signal', 'reachability', 'timing'] as const).map((dim) => (
          <div key={dim} className="rounded-lg border border-[#E5EEFB] bg-[#F7FAFF] px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5B6B86]">{dim}</p>
            <p className="font-mono-code text-sm font-semibold text-[#0A1530] tabular-nums">
              {prospect.dimensions[dim]}
            </p>
          </div>
        ))}
      </div>

      {/* Rule hits & Provenance */}
      <div className="space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B6B86]">
          Score breakdown & provenance
        </p>
        <div className="flex flex-wrap gap-2">
          {prospect.ruleHits.map((hit) => (
            <div key={hit.id} className="inline-flex items-center gap-1.5">
              <ReasonChip label={hit.label} points={hit.points} decayClass={hit.decayClass} />
              <DecayIndicator decayClass={hit.decayClass} multiplier={hit.decayMultiplier} />
            </div>
          ))}
        </div>

        {prospect.provenance.length > 0 && (
          <ul className="pt-2 border-t border-[#EEF3FB] space-y-1 text-xs text-[#4C5E7D]">
            {prospect.provenance.map((pr) => (
              <li key={pr.field} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>{locale === 'ja' ? pr.label.ja : pr.label.en}</strong>: {pr.sourceName}
                </span>
                <span className="font-mono-code text-[11px] text-[#7A8BA8]">
                  {pr.licence} · {pr.fetchedAt}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
