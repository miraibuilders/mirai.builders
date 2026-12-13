'use client';

import React, { useMemo, useState } from 'react';
import { ShieldBan, Trash2 } from 'lucide-react';
import { DNC_KINDS, type DncKind } from '@/lib/admin/types';
import { normalizeDncValue } from '@/lib/admin/math';
import { isAdminRole } from '@/lib/admin/navigation';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import {
  Badge,
  Banner,
  Button,
  ButtonLink,
  EmptyState,
  FormField,
  Input,
  PageHeader,
  Select,
} from '@/components/admin/ui';

const KIND_LABELS: Record<DncKind, string> = {
  corporate_number: 'Corporate number (法人番号)',
  domain: 'Domain',
  phone: 'Phone number',
  name_key: 'Company name key',
};

const KIND_PLACEHOLDERS: Record<DncKind, string> = {
  corporate_number: '1-2345-6789-0123',
  domain: 'https://www.example.co.jp/',
  phone: '03-1234-5678',
  name_key: 'Example Holdings KK',
};

export default function DncSettingsPage() {
  const { user, state, addDncEntry, removeDncEntry } = useAdminStore();
  const [kind, setKind] = useState<DncKind>('corporate_number');
  const [rawValue, setRawValue] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const admin = user ? isAdminRole(user.role) : false;
  const previewNormalized = useMemo(() => normalizeDncValue(kind, rawValue), [kind, rawValue]);

  if (!admin) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Do-Not-Contact (DNC)"
          description="Global suppression list checked before any automated scan or outreach."
        />
        <Banner tone="danger" title="Admin access required">
          Only Admins can view or edit the Do-Not-Contact suppression list.
        </Banner>
        <ButtonLink href="/dashboard" variant="secondary">
          Back to Dashboard
        </ButtonLink>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addDncEntry(kind, rawValue, reason);
    if (!res.ok) {
      setError(res.error ?? 'Could not add entry.');
      return;
    }
    setError('');
    setRawValue('');
    setReason('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Do-Not-Contact (DNC)"
        description="Normalize and suppress corporate numbers, domains, phone numbers, or company names across outbound workflows."
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-4 rounded-xl border border-[#D4E0F5] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(10,21,48,0.03)]"
        >
          <h2 className="text-sm font-semibold text-[#0A1530]">Add suppression rule</h2>
          {error && <Banner tone="danger">{error}</Banner>}

          <FormField label="Match type" htmlFor="dnc-kind" required>
            <Select
              id="dnc-kind"
              name="kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as DncKind)}
            >
              {DNC_KINDS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABELS[k]}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="DNC value"
            htmlFor="dnc-value"
            required
            help={
              previewNormalized
                ? `Normalized key: ${previewNormalized}`
                : 'Hyphens, protocols, and extra whitespace are stripped automatically.'
            }
          >
            <Input
              id="dnc-value"
              name="value"
              value={rawValue}
              onChange={(e) => setRawValue(e.target.value)}
              placeholder={KIND_PLACEHOLDERS[kind]}
            />
          </FormField>

          <FormField label="DNC reason" htmlFor="dnc-reason" optional>
            <Input
              id="dnc-reason"
              name="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Requested opt-out via phone"
            />
          </FormField>

          <Button type="submit" variant="primary" className="w-full">
            <ShieldBan className="w-4 h-4" aria-hidden="true" />
            <span>Add DNC entry</span>
          </Button>
        </form>

        <div className="xl:col-span-8">
          {state.dncEntries.length === 0 ? (
            <EmptyState
              title="Suppression list is empty"
              description="Add a corporate number, domain, phone number, or name key to prevent outreach."
            />
          ) : (
            <div className="ui-table-viewport border border-[#D4E0F5] bg-white shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
              <table className="dnc-table ui-table w-full border-collapse text-left text-sm">
                <caption className="ui-sr-only">Do-Not-Contact suppression list</caption>
                <thead>
                  <tr className="border-b border-[#D4E0F5] bg-[#F5F8FD] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4C5E7D]">
                    <th className="px-4 py-3">Kind</th>
                    <th className="px-4 py-3">Normalized key</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Added</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9F0FA]">
                  {state.dncEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#F7FAFF] transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge tone="neutral">{entry.kind}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-semibold text-[#0A1530]">
                          {entry.normalizedValue}
                        </p>
                        {entry.rawValue !== entry.normalizedValue && (
                          <p className="text-[11px] text-[#7A8BA8]">Raw: {entry.rawValue}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#4C5E7D]">{entry.reason}</td>
                      <td className="px-4 py-3 text-xs font-mono text-[#5B6B86] tabular-nums whitespace-nowrap">
                        {entry.addedAt}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => removeDncEntry(entry.id)}
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
