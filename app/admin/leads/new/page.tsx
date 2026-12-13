'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import { Banner, ButtonLink, PageHeader } from '@/components/admin/ui';
import { LeadForm } from '@/components/admin/LeadForm';
import { canEnqueueScan } from '@/lib/admin/navigation';

export default function NewLeadPage() {
  const router = useRouter();
  const { user, createLead } = useAdminStore();
  const allowed = canEnqueueScan(user?.role ?? 'admin');

  return (
    <div className="space-y-6">
      <PageHeader
        title="New lead"
        description="Add a prospective client and schedule the initial technical follow-up."
        actions={
          <ButtonLink href="/leads" variant="secondary">
            Back to leads
          </ButtonLink>
        }
      />

      {!allowed ? (
        <Banner tone="danger" title="Forbidden">
          Your current role ({user?.role}) cannot create leads. Switch to admin or editor from the account menu to preview this form.
        </Banner>
      ) : (
        <LeadForm
          submitLabel="Create lead"
          onSubmit={(values) => {
            const created = createLead(values);
            router.push(`/leads/${created.id}`);
          }}
        />
      )}
    </div>
  );
}
