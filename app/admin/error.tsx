'use client';

import React from 'react';
import { Banner, Button, PageHeader } from '@/components/admin/ui';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="ui-route-state space-y-6">
      <PageHeader
        title="Something went wrong"
        description="This view could not be loaded. Your session and saved data are unaffected."
      />
      <Banner tone="danger" title="View error">
        {error.message || 'An unexpected error occurred.'}
      </Banner>
      <div>
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
      </div>
    </div>
  );
}
