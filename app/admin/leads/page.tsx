'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Kanban,
  Radar,
  Table2,
  UserPlus,
  X,
} from 'lucide-react';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import {
  Badge,
  Button,
  ButtonLink,
  DataTable,
  Modal,
  PageHeader,
  Select,
  StatCard,
  type DataTableColumn,
} from '@/components/admin/ui';
import { isDateOverdue } from '@/lib/admin/math';
import { canEnqueueScan } from '@/lib/admin/navigation';
import { LEAD_STAGES, type Lead, type LeadStage } from '@/lib/admin/types';

const TODAY = '2026-12-11';

const STAGE_LABEL: Record<LeadStage, string> = {
  new: 'New',
  contacted: 'Contacted',
  checking: 'Checking',
  quoted: 'Quoted',
  won: 'Won',
  lost: 'Lost',
};

const STAGE_TONE: Record<LeadStage, 'info' | 'brand' | 'warning' | 'success' | 'neutral'> = {
  new: 'info',
  contacted: 'neutral',
  checking: 'warning',
  quoted: 'brand',
  won: 'success',
  lost: 'neutral',
};

export default function LeadsPage() {
  const { user, state, moveLeadStage, triggerLeadScan, deleteLead, pushToast } = useAdminStore();
  const editable = canEnqueueScan(user?.role ?? 'admin');

  const [view, setView] = useState<'board' | 'table'>('board');
  const [segment, setSegment] = useState('');
  const [pain, setPain] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [dragLeadId, setDragLeadId] = useState<string | null>(null);
  const [dropStage, setDropStage] = useState<LeadStage | null>(null);
  const [moveModalLead, setMoveModalLead] = useState<Lead | null>(null);

  const activeFilterCount = (segment ? 1 : 0) + (pain ? 1 : 0) + (overdueOnly ? 1 : 0);

  const filtered = useMemo(() => {
    return state.leads.filter((lead) => {
      if (segment && lead.segment !== segment) return false;
      if (pain && lead.pain !== pain) return false;
      if (overdueOnly && !isDateOverdue(lead.nextDate, TODAY)) return false;
      return true;
    });
  }, [state.leads, segment, pain, overdueOnly]);

  const stats = useMemo(() => {
    return {
      total: state.leads.length,
      tierA: state.leads.filter((l) => l.tier === 'A').length,
      newCount: state.leads.filter((l) => l.stage === 'new').length,
      overdue: state.leads.filter(
        (l) => l.stage !== 'won' && l.stage !== 'lost' && isDateOverdue(l.nextDate, TODAY)
      ).length,
      queued: state.leads.filter((l) => l.scanStatus === 'queued').length,
    };
  }, [state.leads]);

  const columns: DataTableColumn<Lead>[] = useMemo(
    () => [
      {
        key: 'company',
        header: 'Company',
        sortValue: (r) => r.company,
        render: (r) => (
          <div className="min-w-[180px]">
            <Link
              href={`/leads/${r.id}`}
              className="font-semibold text-[#0A1530] hover:text-[#1F55D6] transition-colors"
            >
              {r.company}
            </Link>
            <p className="text-[11px] text-[#5B6B86] truncate">{r.websiteUrl || 'No URL'}</p>
          </div>
        ),
      },
      {
        key: 'segment',
        header: 'Segment',
        sortValue: (r) => r.segment,
        render: (r) => <span className="font-mono-code text-xs text-[#3B4E6E]">{r.segment}</span>,
      },
      {
        key: 'score',
        header: 'Score',
        sortValue: (r) => r.score,
        render: (r) => (
          <div className="flex items-center gap-2 min-w-[84px]">
            <div className="w-12 h-1.5 rounded-full bg-[#E5EEFB] overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  r.score >= 80 ? 'bg-[#2A6BFF]' : r.score >= 55 ? 'bg-sky-400' : 'bg-slate-400'
                }`}
                style={{ width: `${Math.min(100, r.score)}%` }}
              />
            </div>
            <span className="font-mono-code text-xs font-semibold tabular-nums">{r.score}</span>
          </div>
        ),
      },
      {
        key: 'tier',
        header: 'Tier',
        sortValue: (r) => r.tier,
        render: (r) => (
          <Badge tone={r.tier === 'A' ? 'brand' : r.tier === 'B' ? 'info' : 'neutral'}>
            {r.tier}
          </Badge>
        ),
      },
      {
        key: 'stage',
        header: 'Stage',
        sortValue: (r) => r.stage,
        render: (r) => <Badge tone={STAGE_TONE[r.stage]}>{STAGE_LABEL[r.stage]}</Badge>,
      },
      {
        key: 'pain',
        header: 'Pain',
        sortValue: (r) => r.pain,
        render: (r) => <Badge tone="neutral">{r.pain}</Badge>,
      },
      {
        key: 'nextDate',
        header: 'Next date',
        sortValue: (r) => r.nextDate,
        render: (r) => {
          const overdue =
            r.stage !== 'won' && r.stage !== 'lost' && isDateOverdue(r.nextDate, TODAY);
          return (
            <span
              className={`font-mono-code text-xs tabular-nums whitespace-nowrap ${
                overdue ? 'text-rose-600 font-semibold' : 'text-[#4C5E7D]'
              }`}
            >
              {r.nextDate}
            </span>
          );
        },
      },
      {
        key: 'contact',
        header: 'Contact',
        render: (r) => (
          <div className="text-xs text-[#3B4E6E] whitespace-nowrap">
            <p className="font-medium text-[#0A1530]">{r.contactName || '—'}</p>
            <p className="text-[11px] text-[#5B6B86]">{r.contactEmail || r.contactPhone || '—'}</p>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leads"
        description="Track qualification scores, passive website scans, and deal progression."
        actions={
          <>
            <ButtonLink href="/contact-requests" variant="secondary">
              Contact requests
            </ButtonLink>
            {editable && (
              <ButtonLink href="/leads/new" variant="primary">
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>New lead</span>
              </ButtonLink>
            )}
          </>
        }
      />

      {/* CRM Command Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <StatCard label="Total leads" value={stats.total} />
        <StatCard label="Tier A" value={stats.tierA} accent="brand" />
        <StatCard label="New stage" value={stats.newCount} />
        <StatCard
          label="Overdue"
          value={stats.overdue}
          accent={stats.overdue > 0 ? 'warning' : 'success'}
        />
        <StatCard label="Pending scans" value={stats.queued} />
      </div>

      {/* Filter Bar + Board/Table Switch */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-[#D4E0F5] bg-white px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-44">
            <Select
              name="segment"
              aria-label="Filter by segment"
              value={segment}
              onChange={(e) => setSegment(e.target.value)}
            >
              <option value="">All segments</option>
              <option value="manufacturing">manufacturing</option>
              <option value="professional_office">professional_office</option>
              <option value="logistics">logistics</option>
              <option value="healthcare">healthcare</option>
              <option value="retail_ec">retail_ec</option>
              <option value="saas_b2b">saas_b2b</option>
            </Select>
          </div>

          <div className="w-40">
            <Select
              name="pain"
              aria-label="Filter by pain"
              value={pain}
              onChange={(e) => setPain(e.target.value)}
            >
              <option value="">All pains</option>
              <option value="legacy_system">legacy_system</option>
              <option value="security_risk">security_risk</option>
              <option value="slow_web">slow_web</option>
              <option value="manual_ops">manual_ops</option>
              <option value="ai_adoption">ai_adoption</option>
            </Select>
          </div>

          <label className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-[#C9D8F5] text-xs font-medium text-[#0A1530] cursor-pointer hover:bg-[#F5F8FD]">
            <input
              type="checkbox"
              name="overdue"
              checked={overdueOnly}
              onChange={(e) => setOverdueOnly(e.target.checked)}
              className="rounded border-[#9BB6EC]"
            />
            <span>Overdue only</span>
          </label>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setSegment('');
                setPain('');
                setOverdueOnly(false);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1F55D6] hover:underline px-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear ({activeFilterCount})</span>
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label="View mode"
          className="inline-flex items-center rounded-lg border border-[#C9D8F5] bg-[#F5F8FD] p-0.5 self-start lg:self-auto"
        >
          <button
            type="button"
            aria-pressed={view === 'board'}
            onClick={() => setView('board')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
              view === 'board' ? 'bg-white text-[#0A1530] shadow-xs' : 'text-[#5B6B86]'
            }`}
          >
            <Kanban className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Board</span>
          </button>
          <button
            type="button"
            aria-pressed={view === 'table'}
            onClick={() => setView('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
              view === 'table' ? 'bg-white text-[#0A1530] shadow-xs' : 'text-[#5B6B86]'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Table</span>
          </button>
        </div>
      </div>

      {/* Kanban Board View */}
      {view === 'board' ? (
        <div className="ui-kanban leads-kanban space-y-2.5">
          <p className="text-xs text-[#5B6B86]">
            Drag a card, or focus it and press Enter to move stages.
          </p>
          <div className="ui-kanban-board flex gap-4 overflow-x-auto pb-4 -mx-1 px-1">
            {LEAD_STAGES.map((stage) => {
              const stageLeads = filtered.filter((l) => l.stage === stage);
              const isDropTarget = dropStage === stage;
              return (
                <section
                  key={stage}
                  data-stage={stage}
                  data-drop-target={isDropTarget ? 'true' : undefined}
                  onDragOver={(e) => {
                    if (!editable) return;
                    e.preventDefault();
                    setDropStage(stage);
                  }}
                  onDragLeave={() => setDropStage(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDropStage(null);
                    const id = e.dataTransfer.getData('text/plain') || dragLeadId;
                    if (id && editable) {
                      moveLeadStage(id, stage);
                    }
                    setDragLeadId(null);
                  }}
                  className={`ui-kanban-column w-[272px] shrink-0 rounded-2xl border p-3 flex flex-col gap-2.5 transition-colors ${
                    isDropTarget
                      ? 'border-[#2A6BFF] bg-[#2A6BFF]/[0.05]'
                      : 'border-[#D4E0F5] bg-[#EDF3FC]/70'
                  }`}
                >
                  <header className="flex items-center justify-between px-1 py-0.5">
                    <div className="flex items-center gap-2">
                      <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#1B2B4B]">
                        {STAGE_LABEL[stage]}
                      </h2>
                    </div>
                    <span className="font-mono-code text-[11px] font-semibold text-[#5B6B86] bg-white border border-[#D4E0F5] rounded-md px-1.5 py-0.5 tabular-nums">
                      {stageLeads.length}
                    </span>
                  </header>

                  <div className="ui-kanban-cards space-y-2.5 min-h-[120px]">
                    {stageLeads.map((lead) => {
                      const overdue =
                        lead.stage !== 'won' &&
                        lead.stage !== 'lost' &&
                        isDateOverdue(lead.nextDate, TODAY);
                      return (
                        <article
                          key={lead.id}
                          data-lead-id={lead.id}
                          data-stage={lead.stage}
                          draggable={editable}
                          onDragStart={(e) => {
                            setDragLeadId(lead.id);
                            e.dataTransfer.setData('text/plain', lead.id);
                          }}
                          onDragEnd={() => {
                            setDragLeadId(null);
                            setDropStage(null);
                          }}
                          className="ui-kanban-card lead-card rounded-xl border border-[#D4E0F5] bg-white p-3.5 shadow-[0_1px_2px_rgba(10,21,48,0.04)] hover:border-[#7FA6FF] transition-all space-y-2.5"
                        >
                          <div
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (editable && (e.key === 'Enter' || e.key === ' ')) {
                                e.preventDefault();
                                setMoveModalLead(lead);
                              }
                            }}
                            className="space-y-2 text-left cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-[#2A6BFF] rounded"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-semibold text-[#0A1530] leading-snug">
                                {lead.company}
                              </p>
                              {overdue && <Badge tone="danger">Due</Badge>}
                            </div>

                            <div className="flex items-center gap-3 text-[11px] text-[#4C5E7D] font-mono-code">
                              <span>
                                Score: <strong className="text-[#0A1530]">{lead.score}</strong>
                              </span>
                              <span>
                                Tier: <strong className="text-[#1F55D6]">{lead.tier}</strong>
                              </span>
                            </div>

                            <div className="w-full h-1 rounded-full bg-[#EAF1FC] overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  lead.score >= 80
                                    ? 'bg-[#2A6BFF]'
                                    : lead.score >= 55
                                      ? 'bg-sky-400'
                                      : 'bg-slate-400'
                                }`}
                                style={{ width: `${Math.min(100, lead.score)}%` }}
                              />
                            </div>

                            <p className="text-[11px] text-[#5B6B86] line-clamp-2">
                              {lead.nextStep || lead.note}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#EEF3FB]">
                            <Link
                              href={`/leads/${lead.id}`}
                              className="text-xs font-semibold text-[#1F55D6] hover:underline"
                            >
                              Open
                            </Link>
                            {editable && (
                              <button
                                type="button"
                                onClick={() => triggerLeadScan(lead.id, 'quick_check')}
                                disabled={lead.scanStatus === 'queued'}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[#3B4E6E] hover:bg-[#EEF3FB] hover:text-[#0A1530] disabled:opacity-50 cursor-pointer"
                              >
                                <Radar className="w-3 h-3" aria-hidden="true" />
                                <span>
                                  {lead.scanStatus === 'queued' ? 'Queued' : 'Trigger scan'}
                                </span>
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        <DataTable
          caption="CRM leads table"
          rows={filtered}
          columns={columns}
          tableClassName="leads-table"
          rowAttrName="data-lead-id"
          searchLabel="Search leads"
          searchPlaceholder="Search company, URL, contact, segment..."
          searchMatch={(r, q) =>
            r.company.toLowerCase().includes(q) ||
            r.websiteUrl.toLowerCase().includes(q) ||
            r.segment.toLowerCase().includes(q) ||
            r.contactName.toLowerCase().includes(q)
          }
          selectable={editable}
          bulkActions={[
            {
              label: 'Mark reviewed',
              onRun: (ids) => pushToast('success', `Bulk action complete (${ids.length})`),
            },
            {
              label: 'Delete',
              tone: 'danger',
              onRun: (ids) => ids.forEach((id) => deleteLead(id)),
            },
          ]}
          emptyTitle="No leads match"
          emptyDescription="Clear active filters or create a new lead."
        />
      )}

      {/* Keyboard Stage Move Modal */}
      <Modal
        open={Boolean(moveModalLead)}
        onClose={() => setMoveModalLead(null)}
        title={moveModalLead ? `Move ${moveModalLead.company} to stage` : ''}
        description="Choose a destination stage for this lead."
        maxWidth="max-w-sm"
        footer={
          <Button variant="secondary" onClick={() => setMoveModalLead(null)}>
            Cancel
          </Button>
        }
      >
        {moveModalLead && (
          <div className="grid grid-cols-2 gap-2">
            {LEAD_STAGES.map((stage) => {
              const current = moveModalLead.stage === stage;
              return (
                <Button
                  key={stage}
                  variant={current ? 'primary' : 'secondary'}
                  onClick={() => {
                    moveLeadStage(moveModalLead.id, stage);
                    setMoveModalLead(null);
                  }}
                >
                  {STAGE_LABEL[stage]}
                </Button>
              );
            })}
          </div>
        )}
      </Modal>
    </div>
  );
}
