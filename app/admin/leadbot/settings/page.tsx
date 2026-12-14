'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  Download,
  Lock,
  Plus,
  RotateCcw,
  Save,
  ShieldBan,
  ShieldCheck,
  Sliders,
  Trash2,
} from 'lucide-react';
import {
  Badge,
  Banner,
  Button,
  FormField,
  Input,
  PageHeader,
  SectionHeader,
  Select,
} from '@/components/admin/ui';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import { useLocale } from '@/components/providers/LocaleProvider';
import {
  isAdminLeadBot,
  useLeadBotStore,
} from '@/components/leadbot/LeadBotStoreProvider';
import { CountrySelector, ReadinessChecklist } from '@/components/leadbot/LeadBotShellParts';
import { StatusBadge, TierBadge } from '@/components/leadbot/kit';
import { LEADBOT_COPY } from '@/lib/leadbot/i18n';
import { previewScoringImpact, validateScoringConfig } from '@/lib/leadbot/scoring';
import type { DncHashEntry, ScoringConfig } from '@/lib/leadbot/types';

export default function LeadBotSettingsPage() {
  const { locale } = useLocale();
  const { user, pushToast } = useAdminStore();
  const {
    state,
    toggleKillSwitch,
    approveLegalReview,
    saveSenderIdentity,
    saveRetention,
    activateScoringConfig,
    addDncHash,
    removeDncHash,
    updatePrivacyRequestStatus,
    resetLeadBotData,
  } = useLeadBotStore();

  const admin = isAdminLeadBot(user?.role);
  const country = state.activeCountry;
  const countrySettings = state.countrySettings[country];
  const activeScoring =
    state.scoringConfigs.find((c) => c.country === country && c.active) ??
    state.scoringConfigs.find((c) => c.country === country) ??
    state.scoringConfigs[0];

  const [killReason, setKillReason] = useState(state.killSwitchReason);
  const [legalNote, setLegalNote] = useState(countrySettings.legalReviewNote);
  const [senderDraft, setSenderDraft] = useState(countrySettings.senderIdentity);
  const [retProspect, setRetProspect] = useState(countrySettings.retentionDaysProspect);
  const [retSendLog, setRetSendLog] = useState(countrySettings.retentionDaysSendLog);
  const [retSuppression, setRetSuppression] = useState(countrySettings.retentionDaysSuppression);

  // Scoring config draft
  const [scoringDraft, setScoringDraft] = useState<ScoringConfig>(activeScoring);
  const [showImpact, setShowImpact] = useState(false);

  // DncManager
  const [dncSearch, setDncSearch] = useState('');
  const [dncKind, setDncKind] = useState<DncHashEntry['kind']>('domain');
  const [dncVal, setDncVal] = useState('');
  const [dncReason, setDncReason] = useState('');

  // Re-sync local editors when country changes cleanly
  const [syncedCountry, setSyncedCountry] = useState(country);
  if (syncedCountry !== country) {
    setSyncedCountry(country);
    setLegalNote(countrySettings.legalReviewNote);
    setSenderDraft(countrySettings.senderIdentity);
    setRetProspect(countrySettings.retentionDaysProspect);
    setRetSendLog(countrySettings.retentionDaysSendLog);
    setRetSuppression(countrySettings.retentionDaysSuppression);
    setScoringDraft(activeScoring);
    setShowImpact(false);
  }

  const scoringErrors = useMemo(
    () => validateScoringConfig(scoringDraft),
    [scoringDraft]
  );

  const impactPreview = useMemo(
    () => previewScoringImpact(state.prospects, scoringDraft),
    [state.prospects, scoringDraft]
  );

  const filteredDnc = useMemo(() => {
    const q = dncSearch.trim().toLowerCase();
    return state.dncHashes.filter((d) => {
      if (d.country !== country) return false;
      if (!q) return true;
      return (
        d.hashOrKey.toLowerCase().includes(q) ||
        d.reason.toLowerCase().includes(q) ||
        d.kind.toLowerCase().includes(q)
      );
    });
  }, [state.dncHashes, country, dncSearch]);

  const privacyRequests = useMemo(
    () => state.privacyRequests.filter((r) => r.country === country),
    [state.privacyRequests, country]
  );

  const overduePrivacyCount = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return privacyRequests.filter((r) => r.status !== 'completed' && r.dueAt < today).length;
  }, [privacyRequests]);

  const handleExportDncCsv = () => {
    const rows = ['kind,hash_or_key,reason,source,added_at']
      .concat(
        filteredDnc.map(
          (d) => `"${d.kind}","${d.hashOrKey}","${d.reason.replaceAll('"', '""')}","${d.source}","${d.addedAt}"`
        )
      )
      .join('\n');
    const blob = new Blob([rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dnc-${country}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('success', 'Exported DNC CSV');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${locale === 'ja' ? LEADBOT_COPY.settingsTitle.ja : LEADBOT_COPY.settingsTitle.en} (${country})`}
        description={locale === 'ja' ? LEADBOT_COPY.settingsDesc.ja : LEADBOT_COPY.settingsDesc.en}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <CountrySelector />
            {admin && (
              <Button size="sm" variant="ghost" onClick={resetLeadBotData}>
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Lead Bot demo</span>
              </Button>
            )}
          </div>
        }
      />

      {!admin && (
        <Banner tone="info" title="Admin governance">
          Only Admin role can modify scoring versions, legal gates, kill switch, sender identity, retention, or DNC lists.
        </Banner>
      )}

      {/* Top Row: ReadinessChecklist + KillSwitchToggle & Legal Gate */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          <ReadinessChecklist />
        </div>

        <section className="lg:col-span-7 rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-5">
          <SectionHeader
            title="KillSwitch & Country Legal Gate"
            description="Immediate global emergency stop and per-country statutory compliance approval."
          />

          {/* KillSwitchToggle */}
          <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-rose-950">
                <AlertOctagon className="w-4 h-4 text-rose-600" aria-hidden="true" />
                <span>Global Kill Switch</span>
              </span>
              <Button
                size="sm"
                variant={state.killSwitchActive ? 'secondary' : 'destructive'}
                disabled={!admin}
                onClick={() => toggleKillSwitch(!state.killSwitchActive, killReason)}
              >
                {state.killSwitchActive ? 'Disable kill switch' : 'Activate kill switch'}
              </Button>
            </div>
            <Input
              value={killReason}
              disabled={!admin}
              onChange={(e) => setKillReason(e.target.value)}
              placeholder="Optional incident reason shown in global banner"
              className="text-xs"
            />
          </div>

          {/* Country Legal Review */}
          <div className="rounded-xl border border-[#DCE6F8] bg-[#F8FAFE] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#0A1530]">
                <ShieldCheck className="w-4 h-4 text-[#2A6BFF]" aria-hidden="true" />
                <span>{country} Legal Review Gate</span>
              </span>
              <Button
                size="sm"
                variant={countrySettings.legalReviewApproved ? 'secondary' : 'primary'}
                disabled={!admin}
                onClick={() =>
                  approveLegalReview(country, !countrySettings.legalReviewApproved, legalNote)
                }
              >
                {countrySettings.legalReviewApproved ? 'Revoke approval' : 'Approve legal review'}
              </Button>
            </div>
            <FormField label="Compliance & statutory sign-off notes" htmlFor="lb-legal-note">
              <Input
                id="lb-legal-note"
                value={legalNote}
                disabled={!admin}
                onChange={(e) => setLegalNote(e.target.value)}
              />
            </FormField>
          </div>
        </section>
      </div>

      {/* ScoringConfigEditor + PreviewImpact + ActivateScoringConfig */}
      <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-5">
        <SectionHeader
          title={`ScoringConfigEditor (${country} · Active v${activeScoring.version})`}
          description="Dimension caps must sum to 100 and thresholds must be strictly descending (A > B > C > D)."
          actions={
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => setShowImpact((s) => !s)}>
                <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showImpact ? 'Hide impact preview' : 'Preview impact'}</span>
              </Button>
              <Button
                size="sm"
                variant="primary"
                disabled={!admin || scoringErrors.length > 0}
                onClick={() => activateScoringConfig(scoringDraft)}
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Activate v{activeScoring.version + 1}</span>
              </Button>
            </div>
          }
        />

        {scoringErrors.length > 0 && (
          <Banner tone="danger" title="Validation errors">
            <ul className="list-disc pl-4 text-xs">
              {scoringErrors.map((er) => (
                <li key={er.field}>{er.message}</li>
              ))}
            </ul>
          </Banner>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {(['fit', 'signal', 'reachability', 'timing'] as const).map((dim) => (
            <FormField key={dim} label={`${dim} cap`} htmlFor={`cap-${dim}`}>
              <Input
                id={`cap-${dim}`}
                type="number"
                disabled={!admin}
                value={scoringDraft.dimensionCaps[dim]}
                onChange={(e) =>
                  setScoringDraft((prev) => ({
                    ...prev,
                    dimensionCaps: { ...prev.dimensionCaps, [dim]: Number(e.target.value) || 0 },
                  }))
                }
              />
            </FormField>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-6 gap-4">
          {(['A', 'B', 'C', 'D'] as const).map((tier) => (
            <FormField key={tier} label={`Tier ${tier} min`} htmlFor={`th-${tier}`}>
              <Input
                id={`th-${tier}`}
                type="number"
                disabled={!admin}
                value={scoringDraft.tierThresholds[tier]}
                onChange={(e) =>
                  setScoringDraft((prev) => ({
                    ...prev,
                    tierThresholds: { ...prev.tierThresholds, [tier]: Number(e.target.value) || 0 },
                  }))
                }
              />
            </FormField>
          ))}
          <FormField label="Min conf for A/B" htmlFor="th-conf">
            <Input
              id="th-conf"
              type="number"
              step="0.05"
              min="0"
              max="1"
              disabled={!admin}
              value={scoringDraft.minConfidenceForAB}
              onChange={(e) =>
                setScoringDraft((prev) => ({
                  ...prev,
                  minConfidenceForAB: Number(e.target.value) || 0,
                }))
              }
            />
          </FormField>
          <FormField label="Verify queue boost" htmlFor="th-boost">
            <Input
              id="th-boost"
              type="number"
              disabled={!admin}
              value={scoringDraft.queueVerifyBoost}
              onChange={(e) =>
                setScoringDraft((prev) => ({
                  ...prev,
                  queueVerifyBoost: Number(e.target.value) || 0,
                }))
              }
            />
          </FormField>
        </div>

        {/* Rule points table */}
        <div className="rounded-xl border border-[#DCE6F8] overflow-hidden">
          <table className="ui-table w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#D4E0F5] bg-[#F5F8FD] text-[11px] font-semibold uppercase text-[#4C5E7D]">
                <th className="px-3.5 py-2.5">Rule</th>
                <th className="px-3.5 py-2.5">Dimension</th>
                <th className="px-3.5 py-2.5">Points</th>
                <th className="px-3.5 py-2.5">Enabled</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3FB]">
              {scoringDraft.rules.map((r, idx) => (
                <tr key={r.ruleKey}>
                  <td className="px-3.5 py-2.5 font-medium text-[#0A1530]">
                    {locale === 'ja' ? r.label.ja : r.label.en}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono-code">{r.dimension}</td>
                  <td className="px-3.5 py-2.5 w-28">
                    <Input
                      type="number"
                      disabled={!admin}
                      value={r.points}
                      onChange={(e) =>
                        setScoringDraft((prev) => ({
                          ...prev,
                          rules: prev.rules.map((item, i) =>
                            i === idx ? { ...item, points: Number(e.target.value) || 0 } : item
                          ),
                        }))
                      }
                      className="h-7 text-xs"
                    />
                  </td>
                  <td className="px-3.5 py-2.5">
                    <input
                      type="checkbox"
                      disabled={!admin}
                      checked={r.enabled}
                      onChange={(e) =>
                        setScoringDraft((prev) => ({
                          ...prev,
                          rules: prev.rules.map((item, i) =>
                            i === idx ? { ...item, enabled: e.target.checked } : item
                          ),
                        }))
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* PreviewImpact Matrix & Top 20 Movers */}
        {showImpact && (
          <div className="rounded-xl border border-[#2A6BFF]/30 bg-[#F4F8FF] p-4 space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#0A1530]">
                PreviewImpact — {impactPreview.changedCount} prospect(s) affected in {country}
              </p>
              <Badge tone="brand">Simulation only</Badge>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase text-[#5B6B86] mb-2">
                  Tier transition matrix (From → To)
                </p>
                <table className="ui-table w-full text-center text-xs bg-white rounded-lg overflow-hidden border border-[#DCE6F8]">
                  <thead>
                    <tr className="bg-[#F5F8FD] border-b border-[#DCE6F8]">
                      <th className="py-1.5 px-2">From\To</th>
                      {(['A', 'B', 'C', 'D', 'X'] as const).map((t) => (
                        <th key={t} className="py-1.5 px-2">{t}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3FB]">
                    {(['A', 'B', 'C', 'D', 'X'] as const).map((from) => (
                      <tr key={from}>
                        <td className="py-1.5 px-2 font-semibold bg-[#F8FAFE]">{from}</td>
                        {(['A', 'B', 'C', 'D', 'X'] as const).map((to) => (
                          <td key={to} className="py-1.5 px-2 font-mono-code">
                            {impactPreview.matrix[from][to]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase text-[#5B6B86] mb-2">
                  Top movers (up to 20)
                </p>
                <div className="max-h-48 overflow-y-auto rounded-lg border border-[#DCE6F8] bg-white divide-y divide-[#EEF3FB] text-xs">
                  {impactPreview.topMovers.map((m) => (
                    <div key={m.prospectId} className="px-3 py-2 flex items-center justify-between gap-2">
                      <span className="truncate font-medium text-[#0A1530]">{m.businessName}</span>
                      <div className="flex items-center gap-1.5 shrink-0 font-mono-code">
                        <span>{m.oldScore}→{m.newScore}</span>
                        <TierBadge tier={m.newTier} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* EmailPolicyReadOnly + SenderIdentityEditor + RetentionSettings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-4">
          <SectionHeader title="EmailPolicyReadOnly & Retention" />
          <div className="rounded-xl border border-[#E5EEFB] bg-[#F8FAFE] p-3.5 space-y-2 text-xs text-[#2B3D5E]">
            <p className="inline-flex items-center gap-1.5 font-semibold text-[#0A1530]">
              <Lock className="w-3.5 h-3.5 text-[#2A6BFF]" aria-hidden="true" />
              <span>Hardcoded safety invariants (read-only)</span>
            </p>
            <ul className="list-disc pl-4 space-y-1">
              <li>Personal-name local parts automatically dropped from outreach</li>
              <li>Mandatory RFC 8058 List-Unsubscribe + signed /u/[token] footer</li>
              <li>Daily per-country warmup cap enforced prior to queue scheduling</li>
            </ul>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <FormField label="Prospect days" htmlFor="ret-pr">
              <Input
                id="ret-pr"
                type="number"
                disabled={!admin}
                value={retProspect}
                onChange={(e) => setRetProspect(Number(e.target.value) || 30)}
              />
            </FormField>
            <FormField label="Send log days" htmlFor="ret-sl">
              <Input
                id="ret-sl"
                type="number"
                disabled={!admin}
                value={retSendLog}
                onChange={(e) => setRetSendLog(Number(e.target.value) || 90)}
              />
            </FormField>
            <FormField label="DNC days" htmlFor="ret-dnc">
              <Input
                id="ret-dnc"
                type="number"
                disabled={!admin}
                value={retSuppression}
                onChange={(e) => setRetSuppression(Number(e.target.value) || 365)}
              />
            </FormField>
          </div>
          {admin && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => saveRetention(country, retProspect, retSendLog, retSuppression)}
            >
              Save retention windows
            </Button>
          )}
        </section>

        <section className="lg:col-span-7 rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-4">
          <SectionHeader
            title={`SenderIdentityEditor (${country})`}
            description="Complete physical address, reply-to, and SPF/DKIM/DMARC flags required for pre-flight pass."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="From name" htmlFor="snd-name">
              <Input
                id="snd-name"
                disabled={!admin}
                value={senderDraft.fromName}
                onChange={(e) => setSenderDraft((p) => ({ ...p, fromName: e.target.value }))}
              />
            </FormField>
            <FormField label="From email" htmlFor="snd-email">
              <Input
                id="snd-email"
                disabled={!admin}
                value={senderDraft.fromEmail}
                onChange={(e) => setSenderDraft((p) => ({ ...p, fromEmail: e.target.value }))}
              />
            </FormField>
            <FormField label="Reply-to" htmlFor="snd-reply">
              <Input
                id="snd-reply"
                disabled={!admin}
                value={senderDraft.replyToEmail}
                onChange={(e) => setSenderDraft((p) => ({ ...p, replyToEmail: e.target.value }))}
              />
            </FormField>
            <FormField label="DMARC policy" htmlFor="snd-dmarc">
              <Select
                id="snd-dmarc"
                disabled={!admin}
                value={senderDraft.dmarcPolicy}
                onChange={(e) =>
                  setSenderDraft((p) => ({
                    ...p,
                    dmarcPolicy: e.target.value as 'none' | 'quarantine' | 'reject',
                  }))
                }
              >
                <option value="none">none</option>
                <option value="quarantine">quarantine</option>
                <option value="reject">reject</option>
              </Select>
            </FormField>
          </div>
          <FormField label="Statutory physical address" htmlFor="snd-addr">
            <Input
              id="snd-addr"
              disabled={!admin}
              value={senderDraft.physicalAddress}
              onChange={(e) => setSenderDraft((p) => ({ ...p, physicalAddress: e.target.value }))}
            />
          </FormField>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!admin}
                  checked={senderDraft.spfVerified}
                  onChange={(e) => setSenderDraft((p) => ({ ...p, spfVerified: e.target.checked }))}
                />
                <span>SPF verified</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!admin}
                  checked={senderDraft.dkimVerified}
                  onChange={(e) => setSenderDraft((p) => ({ ...p, dkimVerified: e.target.checked }))}
                />
                <span>DKIM verified</span>
              </label>
            </div>
            {admin && (
              <Button size="sm" variant="primary" onClick={() => saveSenderIdentity(country, senderDraft)}>
                Save sender identity
              </Button>
            )}
          </div>
        </section>
      </div>

      {/* DncManager & PrivacyRequestsList */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-4">
          <SectionHeader
            title={`DncManager (${filteredDnc.length})`}
            actions={
              <Button size="sm" variant="secondary" onClick={handleExportDncCsv}>
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>CSV export</span>
              </Button>
            }
          />
          <Input
            type="search"
            value={dncSearch}
            onChange={(e) => setDncSearch(e.target.value)}
            placeholder="Search hashed key, domain, corporate #, reason..."
          />
          {admin && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <Select value={dncKind} onChange={(e) => setDncKind(e.target.value as DncHashEntry['kind'])}>
                <option value="domain">domain</option>
                <option value="corporate_number">corporate #</option>
                <option value="email_hash">email hash</option>
                <option value="phone">phone</option>
              </Select>
              <Input
                value={dncVal}
                onChange={(e) => setDncVal(e.target.value)}
                placeholder="domain.co.jp"
              />
              <Input
                value={dncReason}
                onChange={(e) => setDncReason(e.target.value)}
                placeholder="Reason"
              />
              <Button
                variant="primary"
                onClick={async () => {
                  const res = await addDncHash(country, dncKind, dncVal, dncReason);
                  if (res.ok) {
                    setDncVal('');
                    setDncReason('');
                  }
                }}
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add</span>
              </Button>
            </div>
          )}

          <ul className="divide-y divide-[#EEF3FB] text-xs">
            {filteredDnc.map((d) => (
              <li key={d.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <ShieldBan className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
                    <span className="font-mono-code font-semibold text-[#0A1530]">{d.displayMask}</span>
                    <Badge tone="neutral">{d.kind}</Badge>
                  </div>
                  <p className="text-[#5B6B86] mt-0.5">{d.reason} · {d.addedAt}</p>
                </div>
                {admin && (
                  <Button size="sm" variant="ghost" onClick={() => removeDncHash(d.id)}>
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="lg:col-span-6 rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-4">
          <SectionHeader
            title={`PrivacyRequestsList (${privacyRequests.length})`}
            description="14-day SLA deadline tracking for erasure, access, and objection requests."
            actions={
              <Badge tone={overduePrivacyCount > 0 ? 'danger' : 'success'}>
                {overduePrivacyCount} overdue (14d SLA)
              </Badge>
            }
          />
          {privacyRequests.length === 0 ? (
            <p className="text-xs text-[#5B6B86] py-4">No privacy requests filed for {country}.</p>
          ) : (
            <ul className="divide-y divide-[#EEF3FB] text-xs">
              {privacyRequests.map((pr) => (
                <li key={pr.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone="brand">{pr.requestType}</Badge>
                      <span className="font-semibold text-[#0A1530]">{pr.organizationName}</span>
                      <StatusBadge status={pr.status} />
                    </div>
                    <p className="text-[#5B6B86] mt-0.5">
                      {pr.contactEmailMasked} · Received {pr.receivedAt} · Due {pr.dueAt}
                    </p>
                  </div>
                  {admin && pr.status !== 'completed' && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => updatePrivacyRequestStatus(pr.id, 'completed')}
                    >
                      Mark resolved
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
