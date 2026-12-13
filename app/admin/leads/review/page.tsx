'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import {
  Badge,
  Banner,
  ButtonLink,
  EmptyState,
  PageHeader,
  SectionHeader,
  StatCard,
} from '@/components/admin/ui';
import { isDateOverdue } from '@/lib/admin/math';
import { isAdminRole } from '@/lib/admin/navigation';

const TODAY = '2026-12-11';

export default function ReviewQueuePage() {
  const { user, state } = useAdminStore();
  const isAdmin = isAdminRole(user?.role ?? 'admin');

  const items = useMemo(() => {
    return state.leads
      .filter(
        (l) =>
          l.stage !== 'won' &&
          l.stage !== 'lost' &&
          (l.stage === 'new' || isDateOverdue(l.nextDate, TODAY))
      )
      .sort((a, b) => b.score - a.score);
  }, [state.leads]);

  const overdueCount = items.filter((l) => isDateOverdue(l.nextDate, TODAY)).length;
  const newCount = items.filter((l) => l.stage === 'new').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Review queue"
        description="Admin triage for newly captured or overdue pipeline opportunities."
        actions={
          <ButtonLink href="/leads" variant="secondary">
            Open full board
          </ButtonLink>
        }
      />

      {!isAdmin ? (
        <Banner tone="danger" title="Forbidden">
          Review queue is restricted to admin accounts.
        </Banner>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard label="Total queued" value={items.length} accent="brand" />
            <StatCard
              label="Overdue"
              value={overdueCount}
              accent={overdueCount > 0 ? 'warning' : 'success'}
            />
            <StatCard label="New intake" value={newCount} />
          </div>

          <section>
            <SectionHeader title="Needs review" />
            {items.length === 0 ? (
              <EmptyState
                title="Queue clear"
                description="No new or overdue leads need review right now."
              />
            ) : (
              <div className="ui-table-viewport border border-[#D4E0F5] bg-white">
                <table className="ui-table w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#D4E0F5]">
                      <th className="bg-[#F5F8FD] px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#4C5E7D]">
                        Company
                      </th>
                      <th className="bg-[#F5F8FD] px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#4C5E7D]">
                        Stage
                      </th>
                      <th className="bg-[#F5F8FD] px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#4C5E7D]">
                        Priority
                      </th>
                      <th className="bg-[#F5F8FD] px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#4C5E7D]">
                        Score
                      </th>
                      <th className="bg-[#F5F8FD] px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-[#4C5E7D]">
                        Next date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E9F0FA]">
                    {items.map((lead) => {
                      const overdue = isDateOverdue(lead.nextDate, TODAY);
                      return (
                        <tr key={lead.id} className="hover:bg-[#F7FAFF]">
                          <td className="px-4 py-3 font-semibold">
                            <Link href={`/leads/${lead.id}`} className="text-[#0A1530] hover:text-[#1F55D6]">
                              {lead.company}
                            </Link>
                          </td>
                          <td className="px-4 py-3">
                            <Badge tone="info">{lead.stage}</Badge>
                          </td>
                          <td className="px-4 py-3">
                            {overdue ? (
                              <Badge tone="danger">Overdue</Badge>
                            ) : (
                              <Badge tone="brand">New</Badge>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono-code text-xs font-semibold tabular-nums">
                            {lead.score}
                          </td>
                          <td className="px-4 py-3 font-mono-code text-xs text-[#4C5E7D] tabular-nums">
                            {lead.nextDate}
                          </td>
                        </tr>
                      );
                    })}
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
