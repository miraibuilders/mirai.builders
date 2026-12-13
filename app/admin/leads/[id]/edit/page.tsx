'use client';

import React, { use } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import { Banner, ButtonLink, EmptyState, PageHeader } from '@/components/admin/ui';
import { LeadForm } from '@/components/admin/LeadForm';
import { canEnqueueScan } from '@/lib/admin/navigation';

export default function EditLeadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { user, state, updateLead } = useAdminStore();
  const allowed = canEnqueueScan(user?.role ?? 'admin');
  const lead = state.leads.find((l) => l.id === id);

  if (!lead) {
    return (
      <div className="space-y-6">
        <PageHeader title="Edit lead" />
        <EmptyState
          title="Lead not found"
          description="Return to the CRM list to select a valid lead."
          action={
            <ButtonLink href="/leads" variant="primary">
              Back to leads
            </ButtonLink>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit lead"
        description={`${lead.company} · Stage: ${lead.stage} · Score: ${lead.score}`}
        actions={
          <ButtonLink href={`/leads/${lead.id}`} variant="secondary">
            Back to lead
          </ButtonLink>
        }
      />

      {!allowed ? (
        <Banner tone="danger" title="Forbidden">
          Only admin and editor roles can modify leads.
        </Banner>
      ) : (
        <LeadForm
          initial={lead}
          hiddenId={lead.id}
          submitLabel="Save lead"
          onSubmit={(values) => {
            updateLead(lead.id, values);
            router.push(`/leads/${lead.id}`);
          }}
        />
      )}
    </div>
  );
}
