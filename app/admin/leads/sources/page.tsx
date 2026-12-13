'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import {
  Badge,
  Banner,
  EmptyState,
  PageHeader,
  SectionHeader,
  StatCard,
} from '@/components/admin/ui';
import { isAdminRole } from '@/lib/admin/navigation';

export default function SourcesPage() {
  const { user, state } = useAdminStore();
  const isAdmin = isAdminRole(user?.role ?? 'admin');

  const counts = useMemo(() => {
    const statuses = ['completed', 'queued', 'running', 'failed'] as const;
    return statuses.map((status) => ({
      status,
      count: state.scans.filter((s) => s.status === status).length,
    }));
  }, [state.scans]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sources"
        description="Passive health-check worker throughput and recent domain inspections."
      />

      {!isAdmin ? (
        <Banner tone="danger" title="Forbidden">
          Source pipeline telemetry is restricted to admin accounts.
        </Banner>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {counts.map((c) => (
              <StatCard
                key={c.status}
                label={c.status}
                value={c.count}
                accent={
                  c.status === 'completed'
                    ? 'success'
                    : c.status === 'failed'
                      ? 'warning'
                      : 'brand'
                }
              />
            ))}
          </div>

          <section>
            <SectionHeader title="Pipeline status" />
            <div className="ui-table-viewport border border-[#D4E0F5] bg-white">
              <table className="ui-table w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#D4E0F5]">
                    <th className="bg-[#F5F8FD] px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#4C5E7D]">
                      Status
                    </th>
                    <th className="bg-[#F5F8FD] px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#4C5E7D]">
                      Count
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9F0FA]">
                  {counts.map((c) => (
                    <tr key={c.status}>
                      <td className="px-4 py-2.5 capitalize">{c.status}</td>
                      <td className="px-4 py-2.5 font-mono-code font-semibold tabular-nums">
                        {c.count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <SectionHeader title="Recent scans" />
            {state.scans.length === 0 ? (
              <EmptyState
                title="No scans yet"
                description="Trigger a lead scan to populate source health."
              />
            ) : (
              <div className="ui-table-viewport border border-[#D4E0F5] bg-white">
                <table className="ui-table w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#D4E0F5]">
                      <th className="bg-[#F5F8FD] px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#4C5E7D]">
                        Lead
                      </th>
                      <th className="bg-[#F5F8FD] px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#4C5E7D]">
                        Kind
                      </th>
                      <th className="bg-[#F5F8FD] px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#4C5E7D]">
                        Status
                      </th>
                      <th className="bg-[#F5F8FD] px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#4C5E7D]">
                        Timestamp
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E9F0FA]">
                    {state.scans.map((scan) => (
                      <tr key={scan.id} className="hover:bg-[#F7FAFF]">
                        <td className="px-4 py-3">
                          <Link
                            href={`/leads/${scan.leadId}`}
                            className="font-semibold text-[#0A1530] hover:text-[#1F55D6]"
                          >
                            {scan.company}
                          </Link>
                          <span className="block font-mono-code text-[10px] text-[#7A8BA8]">
                            {scan.leadId}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone="neutral">{scan.kind}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            tone={
                              scan.status === 'completed'
                                ? 'success'
                                : scan.status === 'queued'
                                  ? 'warning'
                                  : scan.status === 'failed'
                                    ? 'danger'
                                    : 'info'
                            }
                          >
                            {scan.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-mono-code text-xs text-[#5B6B86] whitespace-nowrap">
                          {scan.createdAt}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
