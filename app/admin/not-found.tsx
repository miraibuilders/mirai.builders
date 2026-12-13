import React from 'react';
import { ButtonLink, EmptyState, PageHeader } from '@/components/admin/ui';

export default function AdminNotFound() {
  return (
    <div className="ui-route-state space-y-6">
      <PageHeader
        title="Page not found"
        description="The internal page you requested does not exist."
      />
      <EmptyState
        title="No matching internal page"
        description="Use the navigation or return to the dashboard."
        action={
          <ButtonLink href="/dashboard" variant="primary">
            Go to dashboard
          </ButtonLink>
        }
      />
    </div>
  );
}
