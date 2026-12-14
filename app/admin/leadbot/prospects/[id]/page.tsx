'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import {
  Ban,
  Check,
  Download,
  Edit3,
  Globe,
  HelpCircle,
  Lock,
  MailPlus,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  Badge,
  Banner,
  Button,
  ButtonLink,
  FormField,
  Input,
  Modal,
  PageHeader,
  SectionHeader,
  Select,
} from '@/components/admin/ui';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import { useLocale } from '@/components/providers/LocaleProvider';
import {
  canEditLeadBot,
  isAdminLeadBot,
  useLeadBotStore,
} from '@/components/leadbot/LeadBotStoreProvider';
import {
  ConfidenceChip,
  DecayIndicator,
  EmptyState,
  EvidenceLink,
  LaneIndicator,
  LockedFieldPill,
  ReasonChip,
  RoleGuard,
  StatusBadge,
  TierBadge,
} from '@/components/leadbot/kit';
import type { Prospect } from '@/lib/leadbot/types';

type TabKey = 'summary' | 'provenance' | 'score' | 'website' | 'contacts' | 'timeline';

function EditFieldInline({
  prospect,
  field,
  label,
  value,
  editable,
}: {
  prospect: Prospect;
  field: 'businessName' | 'websiteUrl' | 'segment' | 'region';
  label: string;
  value: string;
  editable: boolean;
}) {
  const { editProspectField } = useLeadBotStore();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const isLocked = prospect.lockedFields.includes(field);

  return (
    <div className="py-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF3FB] last:border-b-0">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[#5B6B86]">{label}</span>
          {isLocked && <LockedFieldPill />}
        </div>
        {editing ? (
          <div className="mt-1.5 flex items-center gap-2">
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="max-w-sm h-8 text-xs"
            />
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                editProspectField(prospect.id, field, draft);
                setEditing(false);
              }}
            >
              <Lock className="w-3 h-3" aria-hidden="true" />
              <span>Save & lock</span>
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <p className="text-sm font-medium text-[#0A1530] mt-0.5 truncate">{value || '—'}</p>
        )}
      </div>

      {editable && !editing && (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setDraft(value);
            setEditing(true);
          }}
        >
          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Edit</span>
        </Button>
      )}
    </div>
  );
}

function AddContactManualForm({
  prospect,
  editable,
}: {
  prospect: Prospect;
  editable: boolean;
}) {
  const { addManualContact } = useLeadBotStore();
  const [email, setEmail] = useState('');
  const [roleTitle, setRoleTitle] = useState('IT / Security Desk');
  const [evidenceUrl, setEvidenceUrl] = useState(prospect.websiteUrl || '');
  const [excerpt, setExcerpt] = useState('');
  const [error, setError] = useState('');

  if (!editable) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addManualContact(prospect.id, email, roleTitle, evidenceUrl, excerpt);
    if (!res.ok) {
      setError(res.error ?? 'Could not add contact');
      return;
    }
    setError('');
    setEmail('');
    setExcerpt('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-[#D4E0F5] bg-[#F8FAFE] p-4 space-y-3"
    >
      <p className="text-xs font-semibold text-[#0A1530]">
        Add contact manually (role-based addresses only; personal names rejected)
      </p>
      {error && <Banner tone="danger">{error}</Banner>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FormField label="Role email" htmlFor="man-ct-email" required>
          <Input
            id="man-ct-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="security@company.co.jp or info@..."
          />
        </FormField>
        <FormField label="Role title" htmlFor="man-ct-role" required>
          <Input
            id="man-ct-role"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
          />
        </FormField>
        <FormField label="Evidence source URL" htmlFor="man-ct-url" required>
          <Input
            id="man-ct-url"
            value={evidenceUrl}
            onChange={(e) => setEvidenceUrl(e.target.value)}
            placeholder="https://company.co.jp/contact"
          />
        </FormField>
        <FormField label="Excerpt" htmlFor="man-ct-ex" optional>
          <Input
            id="man-ct-ex"
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Published corporate contact page snippet"
          />
        </FormField>
      </div>
      <div className="flex justify-end">
        <Button type="submit" size="sm" variant="primary">
          <MailPlus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add verified role contact</span>
        </Button>
      </div>
    </form>
  );
}

export default function LeadBotProspectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { locale } = useLocale();
  const { user, pushToast } = useAdminStore();
  const {
    state,
    confirmProspect,
    verifyWebsiteManual,
    enrollProspectInCampaign,
  } = useLeadBotStore();

  const editable = canEditLeadBot(user?.role);
  const admin = isAdminLeadBot(user?.role);
  const prospect = state.prospects.find((p) => p.id === id);

  const [tab, setTab] = useState<TabKey>('summary');
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyUrl, setVerifyUrl] = useState('');
  const [verifyNote, setVerifyNote] = useState('');
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [selectedCampaignId, setSelectedCampaignId] = useState(
    state.campaigns[0]?.id ?? ''
  );
  const [enrollError, setEnrollError] = useState('');

  if (!prospect) {
    return (
      <EmptyState
        title="Prospect not found"
        description="The Lead Bot prospect ID could not be found."
        action={
          <ButtonLink href="/leadbot/review" variant="primary">
            Back to review queue
          </ButtonLink>
        }
      />
    );
  }

  const activeConfig = state.scoringConfigs.find(
    (c) => c.country === prospect.country && c.active
  );
  const prospectMessages = state.messages.filter((m) => m.prospectId === prospect.id);

  const handleExportEvidence = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      prospectId: prospect.id,
      businessName: prospect.businessName,
      corporateNumber: prospect.corporateNumber,
      provenance: prospect.provenance,
      evidences: prospect.evidences,
      websiteFindings: prospect.websiteFindings,
      contacts: prospect.contacts,
      messages: prospectMessages.map((m) => ({
        id: m.id,
        status: m.status,
        gateDecisionJson: m.gateDecisionJson,
        consentRecord: m.consentRecord,
      })),
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `evidence-${prospect.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('success', 'Exported evidence bundle JSON');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={prospect.businessName}
        description={`${prospect.country} · #${prospect.corporateNumber} · ${prospect.region} · ${prospect.segment}`}
        meta={
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <TierBadge tier={prospect.tier} provisional={prospect.provisional} />
            <LaneIndicator lane={prospect.lane} />
            <StatusBadge status={prospect.status} />
            <ConfidenceChip value={prospect.confidence} />
            {prospect.dncState !== 'clear' && (
              <Badge tone="danger">
                <Ban className="w-3 h-3" aria-hidden="true" />
                <span>DNC: {prospect.dncState}</span>
              </Badge>
            )}
          </div>
        }
        actions={
          <>
            {prospect.crmLeadId && (
              <ButtonLink href={`/leads/${prospect.crmLeadId}`} variant="secondary">
                Open CRM lead
              </ButtonLink>
            )}
            {editable && prospect.status !== 'confirmed' && (
              <Button variant="secondary" onClick={() => confirmProspect(prospect.id)}>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Confirm</span>
              </Button>
            )}
            {editable && (
              <Button
                variant="secondary"
                onClick={() => {
                  setVerifyUrl(prospect.websiteUrl || 'https://');
                  setVerifyNote('');
                  setVerifyOpen(true);
                }}
              >
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Verify website</span>
              </Button>
            )}
            {editable && (
              <Button
                variant="primary"
                disabled={prospect.dncState !== 'clear'}
                title={prospect.dncState !== 'clear' ? 'Blocked by DNC suppression' : undefined}
                onClick={() => {
                  setEnrollError('');
                  setEnrollOpen(true);
                }}
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{prospect.dncState !== 'clear' ? 'DNC Blocked' : 'Enroll'}</span>
              </Button>
            )}
            <RoleGuard allowed={['admin']} fallback={null}>
              <Button variant="secondary" onClick={handleExportEvidence}>
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export evidence</span>
              </Button>
            </RoleGuard>
          </>
        }
      />

      {prospect.dncState !== 'clear' && (
        <Banner tone="danger" title="Do-Not-Contact active">
          Enrollment and outbound messaging are strictly blocked ({prospect.dncReason || prospect.dncState}).
        </Banner>
      )}

      {/* Tab Bar */}
      <div
        role="tablist"
        aria-label="Prospect detail tabs"
        className="flex flex-wrap items-center gap-1.5 border-b border-[#D7E3F7] pb-2"
      >
        {(
          [
            ['summary', 'Summary'],
            ['provenance', 'Provenance'],
            ['score', 'Score'],
            ['website', 'Website'],
            ['contacts', `Contacts (${prospect.contacts.length})`],
            ['timeline', 'Timeline'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === key
                ? 'bg-[#0A1530] text-white'
                : 'text-[#4C5E7D] hover:text-[#0A1530] hover:bg-[#EEF3FB]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab 1: SummaryTab */}
      {tab === 'summary' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-2">
            <SectionHeader
              title="Core prospect facts"
              description="Editing any field locks it against automated crawler overwrites."
            />
            <EditFieldInline
              prospect={prospect}
              field="businessName"
              label="Business name"
              value={prospect.businessName}
              editable={editable}
            />
            <EditFieldInline
              prospect={prospect}
              field="websiteUrl"
              label="Official website"
              value={prospect.websiteUrl}
              editable={editable}
            />
            <EditFieldInline
              prospect={prospect}
              field="segment"
              label="Segment"
              value={prospect.segment}
              editable={editable}
            />
            <EditFieldInline
              prospect={prospect}
              field="region"
              label="Region"
              value={prospect.region}
              editable={editable}
            />
          </section>

          <section className="lg:col-span-5 rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-4">
            <SectionHeader title="Score & observation" />
            <div className="flex items-center justify-between rounded-xl bg-[#F5F8FD] border border-[#DCE6F8] p-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B6B86]">
                  Composite Score
                </p>
                <p className="font-display text-3xl font-semibold text-[#0A1530] tabular-nums">
                  {prospect.score}
                  <span className="text-sm text-[#5B6B86] font-normal"> / 100</span>
                </p>
              </div>
              <div className="text-right space-y-1">
                <TierBadge tier={prospect.tier} provisional={prospect.provisional} />
                <p className="text-[11px] text-[#5B6B86]">Sort key {prospect.sortKey}</p>
              </div>
            </div>
            <div className="rounded-xl border border-[#E5EEFB] bg-white p-3.5 text-xs text-[#2B3D5E] leading-relaxed">
              <p className="font-semibold text-[#0A1530] mb-1">Generated observation token</p>
              <p>{locale === 'ja' ? prospect.observationSentence.ja : prospect.observationSentence.en}</p>
            </div>
          </section>
        </div>
      )}

      {/* Tab 2: ProvenanceTab */}
      {tab === 'provenance' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-[#D4E0F5] bg-white overflow-hidden">
            <div className="p-4 border-b border-[#E5EEFB]">
              <SectionHeader title="Field-level provenance" description="Tracks source, fetch timestamp, licence, terms snapshot, and lock state." />
            </div>
            <table className="ui-table w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#D4E0F5] bg-[#F5F8FD] text-[11px] font-semibold uppercase tracking-wider text-[#4C5E7D]">
                  <th className="px-4 py-3">Field</th>
                  <th className="px-4 py-3">Value</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Fetched</th>
                  <th className="px-4 py-3">Licence / Terms</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3FB]">
                {prospect.provenance.map((pr) => (
                  <tr key={pr.field}>
                    <td className="px-4 py-3 font-medium">
                      {locale === 'ja' ? pr.label.ja : pr.label.en}
                      {pr.locked && <span className="ml-2"><LockedFieldPill /></span>}
                    </td>
                    <td className="px-4 py-3 font-mono-code text-xs">{pr.value}</td>
                    <td className="px-4 py-3">{pr.sourceName}</td>
                    <td className="px-4 py-3 font-mono-code text-xs text-[#5B6B86]">{pr.fetchedAt}</td>
                    <td className="px-4 py-3 text-xs text-[#5B6B86]">{pr.licence} ({pr.termsVersion})</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-3">
            <SectionHeader title="Source evidence records" />
            {prospect.evidences.length === 0 ? (
              <p className="text-xs text-[#5B6B86]">No raw source records attached yet.</p>
            ) : (
              <div className="space-y-2.5">
                {prospect.evidences.map((ev) => (
                  <div key={ev.id} className="rounded-xl border border-[#E5EEFB] bg-[#F8FAFE] p-3.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <EvidenceLink
                        kind={ev.kind}
                        label={locale === 'ja' ? ev.title.ja : ev.title.en}
                        href={ev.sourceUrl}
                      />
                      <span className="font-mono-code text-[11px] text-[#5B6B86]">
                        {ev.licence} · {ev.observedAt}
                      </span>
                    </div>
                    <p className="text-xs text-[#2B3D5E]">{ev.excerpt}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 3: ScoreTab */}
      {tab === 'score' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-4">
            <SectionHeader title="Dimension breakdown" description="Capped by active country scoring config." />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(['fit', 'signal', 'reachability', 'timing'] as const).map((dim) => {
                const cap = activeConfig?.dimensionCaps[dim] ?? 35;
                const val = prospect.dimensions[dim];
                const pct = Math.min(100, Math.round((val / Math.max(1, cap)) * 100));
                return (
                  <div key={dim} className="rounded-xl border border-[#E5EEFB] p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold uppercase text-[#4C5E7D]">{dim}</span>
                      <span className="font-mono-code font-semibold text-[#0A1530]">
                        {val} / {cap}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EAF1FC] overflow-hidden">
                      <div className="h-full rounded-full bg-[#2A6BFF]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-3">
            <SectionHeader title="Rule hits & decay" />
            <div className="space-y-2">
              {prospect.ruleHits.map((hit) => {
                const ev = prospect.evidences.find((e) => e.id === hit.evidenceId);
                return (
                  <div
                    key={hit.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5EEFB] px-3.5 py-2.5"
                  >
                    <ReasonChip label={hit.label} points={hit.points} decayClass={hit.decayClass} />
                    <div className="flex flex-wrap items-center gap-2">
                      <DecayIndicator decayClass={hit.decayClass} multiplier={hit.decayMultiplier} />
                      {ev && (
                        <EvidenceLink
                          kind={ev.kind}
                          label={locale === 'ja' ? ev.title.ja : ev.title.en}
                          href={ev.sourceUrl}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {prospect.unknowns.length > 0 && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-2.5">
              <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-900">
                <HelpCircle className="w-4 h-4" aria-hidden="true" />
                <span>Unresolved unknowns & verification potential</span>
              </p>
              <ul className="space-y-2 text-xs text-amber-950">
                {prospect.unknowns.map((u) => (
                  <li key={u.id} className="flex items-start justify-between gap-2">
                    <div>
                      <strong>{locale === 'ja' ? u.label.ja : u.label.en}</strong> —{' '}
                      {locale === 'ja' ? u.howToVerify.ja : u.howToVerify.en}
                    </div>
                    <Badge tone={u.resolved ? 'success' : 'warning'}>
                      {u.resolved ? 'Resolved' : `+${u.potentialPoints} pt`}
                    </Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {/* Tab 4: WebsiteTab */}
      {tab === 'website' && (
        <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-4">
          <SectionHeader
            title="Website checks & findings"
            description={`Status: ${prospect.websiteStatus}`}
            actions={
              editable && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setVerifyUrl(prospect.websiteUrl || 'https://');
                    setVerifyNote('');
                    setVerifyOpen(true);
                  }}
                >
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Record manual check</span>
                </Button>
              )
            }
          />
          {prospect.websiteFindings.length === 0 ? (
            <EmptyState
              title="No passive website findings recorded"
              description="Verify the official domain to run or log passive transport checks."
            />
          ) : (
            <div className="space-y-3">
              {prospect.websiteFindings.map((f) => (
                <div key={f.id} className="rounded-xl border border-[#E5EEFB] p-4 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge
                        tone={
                          f.severity === 'critical'
                            ? 'danger'
                            : f.severity === 'warning'
                              ? 'warning'
                              : 'info'
                        }
                      >
                        {f.category} · {f.severity}
                      </Badge>
                      <span className="font-semibold text-sm text-[#0A1530]">
                        {locale === 'ja' ? f.title.ja : f.title.en}
                      </span>
                    </div>
                    <span className="font-mono-code text-[11px] text-[#5B6B86]">{f.checkedAt}</span>
                  </div>
                  <p className="text-xs text-[#334666]">
                    {locale === 'ja' ? f.detail.ja : f.detail.en}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab 5: ContactsTab */}
      {tab === 'contacts' && (
        <div className="space-y-5">
          <AddContactManualForm prospect={prospect} editable={editable} />
          <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-3">
            <SectionHeader title="Discovered & verified role contacts" />
            {prospect.contacts.length === 0 ? (
              <EmptyState
                title="No contacts recorded"
                description="Add a role-based address manually above (personal-name addresses are dropped)."
              />
            ) : (
              <div className="space-y-3">
                {prospect.contacts.map((ct) => (
                  <div
                    key={ct.id}
                    className="rounded-xl border border-[#E5EEFB] p-4 flex flex-wrap items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-code text-sm font-semibold text-[#0A1530]">
                          {ct.email}
                        </span>
                        <Badge tone="brand">{ct.consentBasis}</Badge>
                        {ct.dncBlocked && <Badge tone="danger">DNC Blocked</Badge>}
                      </div>
                      <p className="text-xs text-[#5B6B86]">
                        {ct.roleTitle} · Salutation: {ct.salutation}
                      </p>
                      <p className="text-xs text-[#334666] bg-[#F7FAFF] px-2.5 py-1.5 rounded-lg">
                        “{ct.evidenceExcerpt}”
                      </p>
                    </div>
                    <EvidenceLink kind="consent" label="Contact source" href={ct.evidenceUrl} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 6: TimelineTab */}
      {tab === 'timeline' && (
        <div className="space-y-5">
          <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-3">
            <SectionHeader title="Lead Bot timeline" />
            {prospect.timeline.length === 0 ? (
              <p className="text-xs text-[#5B6B86]">No activity events yet.</p>
            ) : (
              <ul className="divide-y divide-[#EEF3FB]">
                {prospect.timeline.map((ev) => (
                  <li key={ev.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <Badge tone="neutral" className="mr-2">
                        {ev.kind}
                      </Badge>
                      <span className="font-medium text-[#0A1530]">
                        {locale === 'ja' ? ev.summary.ja : ev.summary.en}
                      </span>
                      <span className="text-[#5B6B86]"> · {ev.actor}</span>
                    </div>
                    <span className="font-mono-code text-[#7A8BA8]">{ev.occurredAt}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-3">
            <SectionHeader title={`Outbound messages (${prospectMessages.length})`} />
            {prospectMessages.length === 0 ? (
              <p className="text-xs text-[#5B6B86]">No campaign messages queued or sent yet.</p>
            ) : (
              <ul className="divide-y divide-[#EEF3FB]">
                {prospectMessages.map((msg) => (
                  <li key={msg.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-[#0A1530]">{msg.subject}</p>
                      <p className="text-[#5B6B86]">
                        {msg.channel} · {msg.recipientEmail} · {msg.scheduledFor}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={msg.status} />
                      <Link href="/leadbot/sends" className="text-[#1F55D6] font-semibold hover:underline">
                        Open send log
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* VerifyWebsiteButton Modal */}
      <Modal
        open={verifyOpen}
        onClose={() => setVerifyOpen(false)}
        title={`Verify website — ${prospect.businessName}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setVerifyOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!verifyUrl.startsWith('http')}
              onClick={() => {
                verifyWebsiteManual(prospect.id, verifyUrl, verifyNote);
                setVerifyOpen(false);
              }}
            >
              Verify & lock URL
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Official website URL" htmlFor="pd-vw-url" required>
            <Input
              id="pd-vw-url"
              value={verifyUrl}
              onChange={(e) => setVerifyUrl(e.target.value)}
            />
          </FormField>
          <FormField label="Verification notes" htmlFor="pd-vw-note" optional>
            <Input
              id="pd-vw-note"
              value={verifyNote}
              onChange={(e) => setVerifyNote(e.target.value)}
              placeholder="Matched corporate number on footer"
            />
          </FormField>
        </div>
      </Modal>

      {/* EnrollButton Modal */}
      <Modal
        open={enrollOpen}
        onClose={() => setEnrollOpen(false)}
        title={`Enroll ${prospect.businessName}`}
        description="Queues step 1 in Send log (blocked if DNC or email gate applies)."
        footer={
          <>
            <Button variant="secondary" onClick={() => setEnrollOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!selectedCampaignId}
              onClick={async () => {
                const res = await enrollProspectInCampaign(prospect.id, selectedCampaignId);
                if (!res.ok) {
                  setEnrollError(res.error ?? 'Could not enroll');
                  return;
                }
                setEnrollOpen(false);
              }}
            >
              Enroll now
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {enrollError && <Banner tone="danger">{enrollError}</Banner>}
          <FormField label="Campaign sequence" htmlFor="enr-cmp" required>
            <Select
              id="enr-cmp"
              value={selectedCampaignId}
              onChange={(e) => setSelectedCampaignId(e.target.value)}
            >
              {state.campaigns
                .filter((c) => c.country === prospect.country)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.status})
                  </option>
                ))}
            </Select>
          </FormField>
        </div>
      </Modal>

      {!admin && (
        <p className="text-[11px] text-[#7A8BA8] text-right">
          Note: Evidence bundle export is restricted to Admin role.
        </p>
      )}
    </div>
  );
}
