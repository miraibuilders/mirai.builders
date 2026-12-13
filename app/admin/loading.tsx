import React from 'react';
import { PageHeader, Skeleton, SkeletonTable } from '@/components/admin/ui';

export default function AdminLoading() {
  return (
    <div aria-busy="true" aria-live="polite" className="ui-route-state space-y-6">
      <PageHeader
        title="Loading workspace"
        description="Preparing your internal view."
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-[#D4E0F5] bg-white p-4 space-y-2">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-7 w-16" />
          </div>
        ))}
      </div>
      <SkeletonTable rows={6} cols={5} />
    </div>
  );
}
