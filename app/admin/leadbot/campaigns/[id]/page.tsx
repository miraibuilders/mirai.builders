'use client';

import React, { use } from 'react';
import { ButtonLink } from '@/components/admin/ui';
import { useLeadBotStore } from '@/components/leadbot/LeadBotStoreProvider';
import { CampaignWizard } from '@/components/leadbot/CampaignWizard';
import { EmptyState } from '@/components/leadbot/kit';

export default function CampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { state } = useLeadBotStore();
  const campaign = state.campaigns.find((c) => c.id === id);

  if (!campaign) {
    return (
      <EmptyState
        title="Campaign not found"
        description="The requested sequence does not exist."
        action={
          <ButtonLink href="/leadbot/campaigns" variant="primary">
            Back to campaigns
          </ButtonLink>
        }
      />
    );
  }

  return <CampaignWizard initialCampaign={campaign} />;
}
