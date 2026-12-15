'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  FileCheck2,
  FilePlus2,
  FileSpreadsheet,
  Mail,
  Receipt,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import {
  Badge,
  ButtonLink,
  PageHeader,
  SectionHeader,
  StatCard,
} from '@/components/admin/ui';
import { calculateDocumentTotals, formatJpy, isDateOverdue } from '@/lib/admin/math';
import { canAccessCms, canEnqueueScan } from '@/lib/admin/navigation';
import { LEAD_STAGES, type LeadStage } from '@/lib/admin/types';

const STAGE_META: Record<LeadStage, { label: string; color: string }> = {
  new: { label: 'New', color: 'bg-sky-500' },
  contacted: { label: 'Contacted', color: 'bg-indigo-500' },
  checking: { label: 'Checking', color: 'bg-amber-500' },
  quoted: { label: 'Quoted', color: 'bg-[#2A6BFF]' },
  won: { label: 'Won', color: 'bg-emerald-500' },
  lost: { label: 'Lost', color: 'bg-slate-400' },
};

const TODAY = '2026-12-11';

export default function DashboardPage() {
  const { user, state } = useAdminStore();
  const role = user?.role ?? 'admin';

  const metrics = useMemo(() => {
    const activeLeads = state.leads.filter((l) => l.stage !== 'won' && l.stage !== 'lost');
    const tierA = activeLeads.filter((l) => l.tier === 'A').length;
    const overdue = activeLeads.filter((l) => isDateOverdue(l.nextDate, TODAY)).length;
    const pendingInquiries = state.contactRequests.filter((r) => !r.promotedLeadId).length;
    const billedTotal = state.documents
      .filter((d) => d.type === 'invoice' || d.type === 'receipt')
      .reduce((sum, d) => sum + calculateDocumentTotals(d.items).grandTotal, 0);
    const stageCounts = LEAD_STAGES.map((stage) => ({
      stage,
      count: state.leads.filter((l) => l.stage === stage).length,
    }));
    const focusQueue = [...activeLeads]
      .sort((a, b) => {
        const ao = isDateOverdue(a.nextDate, TODAY) ? 1 : 0;
        const bo = isDateOverdue(b.nextDate, TODAY) ? 1 : 0;
        if (ao !== bo) return bo - ao;
        return b.score - a.score;
      })
      .slice(0, 5);
    const recentActivities = state.leads
      .flatMap((lead) =>
        lead.activities.map((act) => ({
          ...act,
          leadId: lead.id,
          company: lead.company,
        }))
      )
      .slice(0, 6);

    return {
      totalLeads: state.leads.length,
      activeCount: activeLeads.length,
      tierA,
      overdue,
      pendingInquiries,
      billedTotal,
      stageCounts,
      focusQueue,
      recentActivities,
    };
  }, [state]);

  return (
    <div className="container max-w-none space-y-7">
      <PageHeader
        title="Dashboard"
        description="Internal entry point for CRM and content workflows."
        actions={
          <>
            {canEnqueueScan(role) && (
              <ButtonLink href="/leads/new" variant="secondary">
                <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>New lead</span>
              </ButtonLink>
            )}
            <ButtonLink href="/documents/new" variant="primary">
              <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New document</span>
            </ButtonLink>
          </>
        }
      />

      {/* Executive KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active pipeline"
          value={metrics.activeCount}
          hint={`${metrics.tierA} Tier A · ${metrics.totalLeads} total`}
          accent="brand"
          href="/leads"
        />
        <StatCard
          label="Needs follow-up"
          value={metrics.overdue}
          hint="Overdue next-step dates"
          accent={metrics.overdue > 0 ? 'warning' : 'success'}
          href={role === 'admin' ? '/leads/review' : '/leads'}
        />
        <StatCard
          label="Contact requests"
          value={metrics.pendingInquiries}
          hint="Awaiting CRM promotion"
          accent="brand"
          href="/contact-requests"
        />
        <StatCard
          label="Issued PDFs"
          value={state.documents.length}
          hint={`Invoiced / paid: ${formatJpy(metrics.billedTotal)}`}
          accent="success"
          href="/documents"
        />
      </div>

      {role === 'admin' && (
        <section className="flex flex-col gap-4 rounded-2xl border border-[#C9D8F5] bg-[#F7FAFF] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#2A6BFF]/10 text-[#1F55D6]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1F55D6]">
                Access & security
              </p>
              <h2 className="mt-1 font-display text-base font-semibold text-[#0A1530]">
                Invite a teammate with a one-time link and QR code
              </h2>
              <p className="mt-1 text-sm text-[#4C5E7D]">
                The link authorizes only the IP that confirms it, emails credentials to the invited address, and requires TOTP enrollment.
              </p>
            </div>
          </div>
          <ButtonLink href="/admin/security" variant="primary" className="shrink-0">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Create access link</span>
          </ButtonLink>
        </section>
      )}

      {/* Pipeline Velocity Bar */}
      <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
        <SectionHeader
          title="Pipeline distribution"
          description="Live share of leads across all six CRM stages."
          actions={
            <Link
              href="/leads"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F55D6] hover:underline"
            >
              <span>Open board</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          }
        />
        <div className="h-3 w-full rounded-full overflow-hidden bg-[#EAF1FC] flex gap-0.5">
          {metrics.stageCounts.map(({ stage, count }) => {
            if (count === 0) return null;
            const pct = (count / Math.max(1, metrics.totalLeads)) * 100;
            return (
              <div
                key={stage}
                style={{ width: `${pct}%` }}
                className={`${STAGE_META[stage].color} transition-all duration-300`}
                title={`${STAGE_META[stage].label}: ${count}`}
              />
            );
          })}
        </div>
        <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 gap-3">
          {metrics.stageCounts.map(({ stage, count }) => (
            <div key={stage} className="rounded-lg bg-[#F7FAFF] border border-[#E5EEFB] px-3 py-2">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#5B6B86]">
                <span className={`w-2 h-2 rounded-full ${STAGE_META[stage].color}`} aria-hidden="true" />
                <span>{STAGE_META[stage].label}</span>
              </div>
              <p className="mt-1 font-display text-lg font-semibold text-[#0A1530] tabular-nums">
                {count}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Main Split: Focus Queue + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-2xl border border-[#D4E0F5] bg-white p-5 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
          <SectionHeader
            title="Focus queue"
            description="Prioritized by overdue next-step date, then qualification score."
            actions={
              <Link
                href="/leads"
                className="text-xs font-semibold text-[#1F55D6] hover:underline"
              >
                View all
              </Link>
            }
          />
          <ul className="divide-y divide-[#E9F0FA]">
            {metrics.focusQueue.map((lead) => {
              const overdue = isDateOverdue(lead.nextDate, TODAY);
              return (
                <li key={lead.id} className="py-3 first:pt-1 last:pb-1">
                  <Link
                    href={`/leads/${lead.id}`}
                    className="group flex items-start sm:items-center justify-between gap-4 rounded-xl px-2 py-1.5 -mx-2 hover:bg-[#F5F8FD] transition-colors"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#0A1530] group-hover:text-[#1F55D6] truncate">
                          {lead.company}
                        </span>
                        <Badge tone={lead.tier === 'A' ? 'brand' : lead.tier === 'B' ? 'info' : 'neutral'}>
                          Tier {lead.tier} · {lead.score}
                        </Badge>
                        {overdue && <Badge tone="danger">Overdue</Badge>}
                      </div>
                      <p className="text-xs text-[#5B6B86] truncate">{lead.nextStep}</p>
                    </div>
                    <div className="text-right shrink-0 space-y-0.5">
                      <span className="block text-[11px] font-mono-code text-[#4C5E7D] tabular-nums">
                        {lead.nextDate}
                      </span>
                      <span className="block text-[10px] uppercase tracking-wider text-[#7A8BA8]">
                        {lead.stage}
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-[#D4E0F5] bg-white p-5 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
          <SectionHeader
            title="Recent activity"
            description="Latest engineer notes, quotes, and payment updates."
          />
          <ol className="space-y-4">
            {metrics.recentActivities.map((act) => (
              <li key={act.id} className="relative pl-4 border-l-2 border-[#D4E0F5]">
                <span
                  aria-hidden="true"
                  className="absolute -left-[5px] top-1.5 w-2 h-2 rounded-full bg-[#2A6BFF]"
                />
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#5B6B86]">
                  <Link
                    href={`/leads/${act.leadId}`}
                    className="font-semibold text-[#0A1530] hover:text-[#1F55D6] truncate"
                  >
                    {act.company}
                  </Link>
                  <span className="inline-flex items-center gap-1 shrink-0 font-mono-code">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {act.createdAt.slice(5, 16)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#3B4E6E] leading-relaxed">{act.note}</p>
                <p className="mt-0.5 text-[10px] text-[#7A8BA8]">{act.author}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Company Essentials: PDFs & Templates Launchpad */}
      <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
        <SectionHeader
          title="Ready-to-issue company kit"
          description="Generate print-ready A4 PDFs or copy bilingual JA/EN business email templates."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Link
            href="/documents?type=health_check"
            className="group rounded-xl border border-[#D4E0F5] hover:border-[#2A6BFF] bg-[#F8FAFE] hover:bg-white p-4 transition-all"
          >
            <ShieldAlert className="w-5 h-5 text-[#269AD9] mb-2.5" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#0A1530]">Health Check Report</p>
            <p className="mt-0.5 text-xs text-[#5B6B86]">A4 passive website audit PDF with scores & roadmap</p>
          </Link>
          <Link
            href="/documents/new?type=invoice"
            className="group rounded-xl border border-[#D4E0F5] hover:border-[#2A6BFF] bg-[#F8FAFE] hover:bg-white p-4 transition-all"
          >
            <FileSpreadsheet className="w-5 h-5 text-[#2A6BFF] mb-2.5" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#0A1530]">Qualified Invoice</p>
            <p className="mt-0.5 text-xs text-[#5B6B86]">Japan インボイス 10%/8% tax breakdown PDF</p>
          </Link>
          <Link
            href="/documents/new?type=receipt"
            className="group rounded-xl border border-[#D4E0F5] hover:border-[#2A6BFF] bg-[#F8FAFE] hover:bg-white p-4 transition-all"
          >
            <Receipt className="w-5 h-5 text-emerald-600 mb-2.5" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#0A1530]">Receipt & Estimate</p>
            <p className="mt-0.5 text-xs text-[#5B6B86]">領収書, 御見積書, SOW proposals & delivery slips</p>
          </Link>
          <Link
            href="/templates"
            className="group rounded-xl border border-[#D4E0F5] hover:border-[#2A6BFF] bg-[#F8FAFE] hover:bg-white p-4 transition-all"
          >
            <Mail className="w-5 h-5 text-[#0D2A6B] mb-2.5" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#0A1530]">Email Templates (8)</p>
            <p className="mt-0.5 text-xs text-[#5B6B86]">Live merge-tag JA/EN plain text & HTML export</p>
          </Link>
        </div>
      </section>

      {/* Workspaces Shortcut Strip (preserves brief .cms-nav contract) */}
      <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5">
        <SectionHeader
          title="Workspaces"
          description="Open a workspace to continue."
        />
        <nav aria-label="Workspaces" className="cms-nav flex flex-wrap items-center gap-2.5">
          {role !== 'user' && (
            <ButtonLink href="/leads" variant="secondary">
              Leads
            </ButtonLink>
          )}
          <ButtonLink href="/documents" variant="secondary">
            <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Documents</span>
          </ButtonLink>
          {role !== 'user' && (
            <ButtonLink href="/templates" variant="secondary">
              Email templates
            </ButtonLink>
          )}
          {canAccessCms(role) && (
            <ButtonLink href="/cms" variant="secondary">
              {role === 'viewer' ? 'CMS (read-only)' : 'CMS'}
            </ButtonLink>
          )}
        </nav>
      </section>
    </div>
  );
}
