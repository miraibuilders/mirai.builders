'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Check } from 'lucide-react';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import {
  Badge,
  Banner,
  Button,
  ButtonLink,
  DataTable,
  Modal,
  PageHeader,
  type DataTableColumn,
} from '@/components/admin/ui';
import { canEnqueueScan } from '@/lib/admin/navigation';
import type { ContactRequest } from '@/lib/admin/types';

export default function ContactRequestsPage() {
  const router = useRouter();
  const { user, state, promoteContactRequest } = useAdminStore();
  const allowed = canEnqueueScan(user?.role ?? 'admin');
  const [inspectItem, setInspectItem] = useState<ContactRequest | null>(null);

  const columns: DataTableColumn<ContactRequest>[] = useMemo(
    () => [
      {
        key: 'receivedAt',
        header: 'Received',
        sortValue: (r) => r.receivedAt,
        render: (r) => (
          <span className="font-mono-code text-xs text-[#4C5E7D] whitespace-nowrap">
            {r.receivedAt}
          </span>
        ),
      },
      {
        key: 'name',
        header: 'Name',
        sortValue: (r) => r.name,
        render: (r) => <span className="font-semibold text-[#0A1530] whitespace-nowrap">{r.name}</span>,
      },
      {
        key: 'company',
        header: 'Company',
        sortValue: (r) => r.company,
        render: (r) => <span className="whitespace-nowrap">{r.company}</span>,
      },
      {
        key: 'email',
        header: 'Email',
        sortValue: (r) => r.email,
        render: (r) => <span className="text-xs text-[#3B4E6E]">{r.email}</span>,
      },
      {
        key: 'phone',
        header: 'Phone',
        render: (r) => (
          <span className="font-mono-code text-xs text-[#5B6B86] whitespace-nowrap">
            {r.phone}
          </span>
        ),
      },
      {
        key: 'message',
        header: 'Message',
        render: (r) => (
          <button
            type="button"
            onClick={() => setInspectItem(r)}
            className="text-left text-xs text-[#334666] hover:text-[#1F55D6] line-clamp-2 max-w-[260px] cursor-pointer"
          >
            {r.message}
          </button>
        ),
      },
      {
        key: 'lead',
        header: 'Lead',
        render: (r) =>
          r.promotedLeadId ? (
            <Link
              href={`/leads/${r.promotedLeadId}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F55D6] hover:underline whitespace-nowrap"
            >
              <span>View lead</span>
              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
            </Link>
          ) : (
            <span className="text-xs text-[#8FA3C4]">—</span>
          ),
      },
      {
        key: 'action',
        header: 'Action',
        render: (r) =>
          r.promotedLeadId ? (
            <Badge tone="success">
              <Check className="w-3 h-3" aria-hidden="true" />
              Promoted
            </Badge>
          ) : (
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                const lead = promoteContactRequest(r.id);
                if (lead) router.push(`/leads/${lead.id}`);
              }}
            >
              Promote to lead
            </Button>
          ),
      },
    ],
    [promoteContactRequest, router]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contact requests"
        description="Inquiries waiting to be promoted into the CRM."
        actions={
          <ButtonLink href="/leads" variant="secondary">
            Back to leads
          </ButtonLink>
        }
      />

      {!allowed ? (
        <Banner tone="danger" title="Forbidden">
          You do not have permission to view or promote contact requests.
        </Banner>
      ) : (
        <DataTable
          caption="Incoming contact requests"
          rows={state.contactRequests}
          columns={columns}
          rowAttrName="data-contact-request-id"
          searchLabel="Search contact requests"
          searchPlaceholder="Search name, company, email, message..."
          searchMatch={(r, q) =>
            r.name.toLowerCase().includes(q) ||
            r.company.toLowerCase().includes(q) ||
            r.email.toLowerCase().includes(q) ||
            r.message.toLowerCase().includes(q)
          }
          defaultSortKey="receivedAt"
          defaultSortDir="desc"
          emptyTitle="No contact requests"
          emptyDescription="New inquiries submitted from the public contact form will appear here."
        />
      )}

      <Modal
        open={Boolean(inspectItem)}
        onClose={() => setInspectItem(null)}
        title={inspectItem ? `${inspectItem.company} — ${inspectItem.name}` : ''}
        description={inspectItem ? `${inspectItem.email} · ${inspectItem.phone} · ${inspectItem.receivedAt}` : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setInspectItem(null)}>
              Close
            </Button>
            {inspectItem && !inspectItem.promotedLeadId && (
              <Button
                variant="primary"
                onClick={() => {
                  const lead = promoteContactRequest(inspectItem.id);
                  setInspectItem(null);
                  if (lead) router.push(`/leads/${lead.id}`);
                }}
              >
                Promote to lead
              </Button>
            )}
          </>
        }
      >
        {inspectItem && (
          <p className="text-sm text-[#1B2B4B] leading-relaxed whitespace-pre-wrap">
            {inspectItem.message}
          </p>
        )}
      </Modal>
    </div>
  );
}
