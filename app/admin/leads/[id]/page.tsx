'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Edit3,
  FilePlus2,
  Globe,
  Mail,
  Phone,
  Radar,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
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
  SectionHeader,
  Textarea,
} from '@/components/admin/ui';
import { canEnqueueScan } from '@/lib/admin/navigation';
import { LEAD_STAGES, type LeadStage } from '@/lib/admin/types';
import { CrmLeadBotPanel } from '@/components/leadbot/CrmLeadBotPanel';

export default function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const {
    user,
    state,
    moveLeadStage,
    triggerLeadScan,
    addLeadActivity,
    deleteLead,
  } = useAdminStore();

  const editable = canEnqueueScan(user?.role ?? 'admin');
  const lead = state.leads.find((l) => l.id === id);

  const [note, setNote] = useState('');
  const [nextStep, setNextStep] = useState('');
  const [nextDate, setNextDate] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  if (!lead) {
    return (
      <div className="space-y-6">
        <PageHeader title="Lead not found" />
        <EmptyState
          title="No matching lead"
          description="This lead may have been deleted or moved."
          action={
            <ButtonLink href="/leads" variant="primary">
              Back to leads
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const linkedDocs = state.documents.filter((d) => d.leadId === lead.id);

  const handleScan = (kind: 'quick_check' | 'detail_brief') => {
    setNotice(kind === 'detail_brief' ? 'detail queued' : 'scan queued');
    triggerLeadScan(lead.id, kind);
  };

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    addLeadActivity(lead.id, note, nextStep, nextDate);
    setNote('');
    setNextStep('');
    setNextDate('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={lead.company}
        description={lead.websiteUrl || 'No website registered'}
        meta={
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge tone={lead.tier === 'A' ? 'brand' : lead.tier === 'B' ? 'info' : 'neutral'}>
              Tier {lead.tier} · Score {lead.score}
            </Badge>
            <Badge tone="info">{lead.stage}</Badge>
            <Badge tone="neutral">{lead.segment}</Badge>
          </div>
        }
        actions={
          <>
            <ButtonLink href="/leads" variant="ghost">
              Back to leads
            </ButtonLink>
            {editable && (
              <>
                <ButtonLink href={`/leads/${lead.id}/edit`} variant="secondary">
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Edit</span>
                </ButtonLink>
                <Button
                  variant="secondary"
                  disabled={lead.scanStatus === 'queued'}
                  onClick={() => handleScan('quick_check')}
                >
                  <Radar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Trigger scan</span>
                </Button>
                <Button
                  variant="primary"
                  disabled={lead.scanStatus === 'queued'}
                  onClick={() => handleScan('detail_brief')}
                >
                  <span>Analyse in detail</span>
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => {
                    deleteLead(lead.id);
                    router.push('/leads');
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Delete lead</span>
                </Button>
              </>
            )}
          </>
        }
      />

      {!editable && (
        <Banner tone="info" title="Read-only access">
          Your role ({user?.role}) can inspect leads and documents but cannot modify records.
        </Banner>
      )}

      {notice && (
        <Banner tone="success" onDismiss={() => setNotice(null)} className="lead-notice">
          {notice}
        </Banner>
      )}

      {/* Stage Stepper + Next Step Callout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-2xl border border-[#D4E0F5] bg-white p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6B86]">
              Pipeline stage
            </span>
            <span className="font-mono-code text-xs text-[#4C5E7D]">
              Score {lead.score}/100
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {LEAD_STAGES.map((st: LeadStage) => {
              const active = lead.stage === st;
              return (
                <button
                  key={st}
                  type="button"
                  disabled={!editable}
                  onClick={() => moveLeadStage(lead.id, st)}
                  className={`h-8 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer disabled:cursor-default ${
                    active
                      ? 'bg-[#2A6BFF] text-white font-semibold'
                      : 'bg-[#F2F6FD] text-[#4C5E7D] hover:bg-[#E4EDFB]'
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-[#2A6BFF]/30 bg-gradient-to-br from-[#F4F8FF] to-white p-4 space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1F55D6]">
            Next step · {lead.nextDate || 'Unscheduled'}
          </span>
          <p className="text-sm font-semibold text-[#0A1530]">
            {lead.nextStep || 'No next step assigned'}
          </p>
          <div className="pt-2 flex flex-wrap gap-2">
            <Link
              href={`/documents/new?type=health_check&leadId=${lead.id}`}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1F55D6] hover:underline"
            >
              <ShieldAlert className="w-3 h-3" aria-hidden="true" />
              <span>Health Check PDF</span>
            </Link>
            <span className="text-[#C9D8F5]">·</span>
            <Link
              href={`/documents/new?type=estimate&leadId=${lead.id}`}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1F55D6] hover:underline"
            >
              <FilePlus2 className="w-3 h-3" aria-hidden="true" />
              <span>Estimate PDF</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          {/* Scan Summary & Internal Detail Brief */}
          <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-3">
            <SectionHeader
              title="Scan summary & internal detail brief"
              description={
                lead.lastScannedAt
                  ? `Last checked: ${lead.lastScannedAt}`
                  : 'No completed scan recorded yet.'
              }
              actions={
                <Badge
                  tone={
                    lead.scanStatus === 'completed'
                      ? 'success'
                      : lead.scanStatus === 'queued'
                        ? 'warning'
                        : 'neutral'
                  }
                >
                  {lead.scanStatus}
                </Badge>
              }
            />
            <p className="text-sm text-[#1B2B4B] bg-[#F7FAFF] border border-[#E5EEFB] rounded-xl px-4 py-3">
              {lead.scanSummary}
            </p>
            <pre className="lead-detail-brief whitespace-pre-wrap rounded-xl bg-[#040C1E] text-[#DCE7FA] font-mono-code text-xs leading-relaxed p-4 overflow-x-auto">
              {lead.detailBrief}
            </pre>
          </section>

          <CrmLeadBotPanel leadId={lead.id} companyName={lead.company} />

          {/* Activity Composer */}
          {editable && (
            <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5">
              <SectionHeader
                title="Log activity"
                description="Record call notes or email milestones and optionally update the next step."
              />
              <form onSubmit={handleAddActivity} className="space-y-3.5">
                <FormField label="Note" htmlFor="act-note" required>
                  <Textarea
                    id="act-note"
                    name="note"
                    required
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Discussed phased cutover plan and NDA timeline..."
                  />
                </FormField>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormField label="Next step" htmlFor="act-next-step" optional>
                    <Input
                      id="act-next-step"
                      name="nextStep"
                      value={nextStep}
                      onChange={(e) => setNextStep(e.target.value)}
                      placeholder="Send quote"
                    />
                  </FormField>
                  <FormField label="Next date" htmlFor="act-next-date" optional>
                    <Input
                      id="act-next-date"
                      name="nextDate"
                      type="date"
                      value={nextDate}
                      onChange={(e) => setNextDate(e.target.value)}
                    />
                  </FormField>
                </div>
                <div className="flex justify-end">
                  <Button type="submit" variant="primary">
                    Add activity
                  </Button>
                </div>
              </form>
            </section>
          )}

          {/* Activity History Table */}
          <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5">
            <SectionHeader title="Activity history" />
            {lead.activities.length === 0 ? (
              <p className="text-xs text-[#5B6B86] py-4">No activity logged yet.</p>
            ) : (
              <div className="ui-table-viewport border border-[#E5EEFB]">
                <table className="lead-activity-list ui-table w-full text-left text-xs sm:text-sm">
                  <caption className="ui-sr-only">Lead activity history</caption>
                  <thead>
                    <tr className="border-b border-[#E5EEFB]">
                      <th className="bg-[#F5F8FD] px-3.5 py-2.5 text-[11px] font-semibold text-[#4C5E7D]">
                        When
                      </th>
                      <th className="bg-[#F5F8FD] px-3.5 py-2.5 text-[11px] font-semibold text-[#4C5E7D]">
                        Author
                      </th>
                      <th className="bg-[#F5F8FD] px-3.5 py-2.5 text-[11px] font-semibold text-[#4C5E7D]">
                        Note
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3FB]">
                    {lead.activities.map((a) => (
                      <tr key={a.id}>
                        <td className="px-3.5 py-3 font-mono-code text-[11px] text-[#5B6B86] whitespace-nowrap">
                          {a.createdAt}
                        </td>
                        <td className="px-3.5 py-3 font-medium text-[#0A1530] whitespace-nowrap">
                          {a.author}
                        </td>
                        <td className="px-3.5 py-3 text-[#334666]">
                          <p>{a.note}</p>
                          {a.nextStep && (
                            <p className="mt-1 text-[11px] text-[#1F55D6]">
                              Next: {a.nextStep} {a.nextDate ? `(${a.nextDate})` : ''}
                            </p>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Right Metadata Column */}
        <aside className="lg:col-span-4 space-y-5">
          <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#5B6B86]">
              Overview
            </h2>
            <dl className="divide-y divide-[#EEF3FB] text-sm">
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-[#5B6B86]">Segment</dt>
                <dd className="font-mono-code text-xs text-[#0A1530]">{lead.segment}</dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-[#5B6B86]">Primary pain</dt>
                <dd className="font-mono-code text-xs text-[#0A1530]">{lead.pain}</dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-[#5B6B86]">Reachability</dt>
                <dd className="font-mono-code text-xs text-[#0A1530]">{lead.reachability}</dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-[#5B6B86]">Size proxy</dt>
                <dd className="font-mono-code text-xs text-[#0A1530]">{lead.sizeProxy}</dd>
              </div>
            </dl>
            {lead.note && (
              <div className="pt-2 border-t border-[#EEF3FB]">
                <p className="text-[11px] font-semibold text-[#5B6B86] mb-1">Context note</p>
                <p className="text-xs text-[#334666] leading-relaxed">{lead.note}</p>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-2.5 text-sm">
            <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#5B6B86]">
              Contact
            </h2>
            <p className="font-semibold text-[#0A1530]">{lead.contactName || 'Not assigned'}</p>
            {lead.contactEmail && (
              <p className="flex items-center gap-2 text-xs text-[#3B4E6E]">
                <Mail className="w-3.5 h-3.5 text-[#7A8BA8]" aria-hidden="true" />
                <span>{lead.contactEmail}</span>
              </p>
            )}
            {lead.contactPhone && (
              <p className="flex items-center gap-2 text-xs text-[#3B4E6E] font-mono-code">
                <Phone className="w-3.5 h-3.5 text-[#7A8BA8]" aria-hidden="true" />
                <span>{lead.contactPhone}</span>
              </p>
            )}
            {lead.websiteUrl && (
              <p className="flex items-center gap-2 text-xs text-[#1F55D6] truncate">
                <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{lead.websiteUrl}</span>
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#5B6B86]">
                Documents ({linkedDocs.length})
              </h2>
              <Link
                href={`/documents/new?leadId=${lead.id}`}
                className="text-xs font-semibold text-[#1F55D6] hover:underline"
              >
                + Issue PDF
              </Link>
            </div>
            {linkedDocs.length === 0 ? (
              <p className="text-xs text-[#5B6B86]">No PDFs issued for this lead yet.</p>
            ) : (
              <ul className="space-y-2">
                {linkedDocs.map((doc) => (
                  <li key={doc.id}>
                    <Link
                      href={`/documents?preview=${doc.id}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#E5EEFB] bg-[#F8FAFE] hover:border-[#2A6BFF] px-3 py-2 text-xs transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0A1530] truncate">
                          {doc.invoiceNumber}
                        </p>
                        <p className="text-[11px] text-[#5B6B86] capitalize">
                          {doc.type.replace('_', ' ')} · {doc.issueDate}
                        </p>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[#7A8BA8] shrink-0" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
