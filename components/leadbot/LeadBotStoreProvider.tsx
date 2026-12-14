'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import type { AdminRole } from '@/lib/admin/types';
import { createInitialLeadBotState } from '@/lib/leadbot/seed';
import type {
  Campaign,
  CountryCode,
  DncHashEntry,
  LeadBotWorkspaceState,
  OutboundMessage,
  PrivacyRequest,
  Prospect,
  ProspectStatus,
  ProspectTier,
  ScoringConfig,
  SenderIdentity,
} from '@/lib/leadbot/types';

function mapStatus(s: string): ProspectStatus {
  if (s === 'needs_review') return 'in_review';
  if (s === 'qualified' || s === 'enrolled' || s === 'contacted' || s === 'replied') return 'confirmed';
  if (s === 'dnc' || s === 'unsubscribed' || s === 'suppressed') return 'rejected';
  if (s === 'archived') return 'snoozed';
  if (s === 'discovered' || s === 'in_review' || s === 'confirmed' || s === 'rejected' || s === 'snoozed' || s === 'merged') return s;
  return 'discovered';
}
function mapTier(t: any): ProspectTier {
  return (['A', 'B', 'C', 'D', 'X'] as const).includes(t) ? t : 'X';
}

function mapProspect(row: any): Prospect {
  const total = Number(row.scoreTotal ?? 0);
  const tier = mapTier(row.scoreTier);
  return {
    id: row.id,
    country: (row.countryCode || 'JP') as CountryCode,
    businessName: row.name || row.nameCore || row.id,
    corporateNumber: row.corpId || '',
    domain: row.primaryDomain || '',
    websiteUrl: row.primaryDomain ? `https://${row.primaryDomain}` : '',
    segment: row.segment || 'unknown',
    region: row.regionCode || row.city || '',
    status: mapStatus(row.status),
    lane: 'normal',
    tier,
    provisional: Boolean(row.scoreStale) || row.status === 'needs_review',
    score: total,
    sortKey: total,
    confidence: Number(row.scoreConfidence ?? 0),
    websiteStatus: row.websiteStatus === 'has_site' ? 'unverified' : row.websiteStatus === 'dead' ? 'unreachable' : 'no_site',
    sourceName: row.corpIdScheme || 'source',
    discoveredAt: row.firstSeenAt ? new Date(row.firstSeenAt).toLocaleString() : '',
    observationSentence: { ja: `${row.name || 'この事業者'}の公開情報を確認しました。`, en: `Observed public signals for ${row.name || 'this business'}.` },
    lockedFields: [],
    dncState: row.status === 'dnc' ? 'suppressed' : 'clear',
    dimensions: { fit: 0, signal: 0, reachability: 0, timing: 0 },
    ruleHits: [],
    unknowns: [],
    evidences: [],
    provenance: [],
    websiteFindings: [],
    contacts: [],
    timeline: [],
    enrolledCampaignIds: [],
  };
}

function mapSource(row: any) {
  return {
    id: row.id,
    country: (row.countryCode || row.country || 'JP') as CountryCode,
    name: row.name || row.id,
    kind: (row.category === 'import' ? 'csv_import' : row.category === 'map' ? 'opendata' : 'registry') as any,
    enabled: row.status === 'enabled' || Boolean(row.enabled),
    circuitState: (row.circuitState || 'closed') as any,
    termsApproved: Boolean(row.termsApproved),
    termsVersion: row.termsVersion || '1',
    termsAgeDays: row.termsAgeDays || 0,
    termsChanged: Boolean(row.termsChanged),
    termsSummary: { ja: row.licence || '', en: row.licence || '' },
    licence: row.licence || '',
    lastRunAt: row.lastRunAt ? new Date(row.lastRunAt).toLocaleString() : null,
    sevenDaySuccessRate: row.sevenDaySuccessRate ?? 0,
    newCount: row.newCount ?? 0,
    updatedCount: row.updatedCount ?? 0,
    freshnessDays: row.freshnessDays ?? 0,
    quotaUsed: 0,
    quotaLimit: 100,
    errorClassCounts: {},
    coverageProbe: [],
  };
}

function mapRun(row: any) {
  return {
    id: row.id,
    country: (row.countryCode || 'JP') as CountryCode,
    sourceId: row.sourceId,
    sourceName: row.sourceId,
    region: '',
    segment: '',
    status: (row.status || 'completed') as any,
    circuitState: 'closed' as const,
    createdCount: row.created || 0,
    updatedCount: row.updated || 0,
    errorCount: row.errors || 0,
    errorSummary: row.errorSummary || undefined,
    startedAt: row.startedAt ? new Date(row.startedAt).toLocaleString() : '',
    finishedAt: row.finishedAt ? new Date(row.finishedAt).toLocaleString() : undefined,
  };
}

function mapMessage(row: any): OutboundMessage {
  return {
    id: row.id,
    country: 'JP',
    campaignId: row.enrollmentId || '',
    campaignName: row.enrollmentId || '',
    prospectId: row.prospectId || '',
    prospectName: row.prospectId || '',
    recipientEmail: row.toEmailNorm || '',
    channel: (row.channel || 'email') as any,
    status: (row.status || 'pending_review') as any,
    approvalMode: row.approvalMode === 'human' ? 'human' : 'pending',
    approvedBy: row.approvedBy || undefined,
    approvedAt: row.approvedAt ? new Date(row.approvedAt).toLocaleString() : undefined,
    scheduledFor: row.scheduledFor ? new Date(row.scheduledFor).toLocaleString() : '',
    sentAt: row.sentAt ? new Date(row.sentAt).toLocaleString() : undefined,
    subject: row.subject || '',
    renderedBody: row.bodyText || '',
    rawEml: '',
    headersJson: {},
    gateDecisionJson: { allowed: true, checks: [] },
    consentRecord: { basis: 'published_business_address', sourceUrl: '', verifiedAt: '' },
    events: [],
    errorMessage: row.error || undefined,
  };
}

function mapDncFromProspects(prospects: Prospect[]): DncHashEntry[] {
  return [];
}

export function canEditLeadBot(role?: AdminRole): boolean {
  return role === 'admin' || role === 'editor';
}

export function isAdminLeadBot(role?: AdminRole): boolean {
  return role === 'admin';
}

interface LeadBotContextValue {
  hydrated: boolean;
  state: LeadBotWorkspaceState;
  refresh: () => Promise<void>;
  setCountry: (country: CountryCode) => void;
  toggleKillSwitch: (active: boolean, reason?: string) => void;
  approveLegalReview: (country: CountryCode, approved: boolean, note?: string) => void;
  saveSenderIdentity: (country: CountryCode, sender: SenderIdentity) => void;
  saveRetention: (country: CountryCode, prospectDays: number, sendLogDays: number, suppressionDays: number) => void;
  approveSourceTerms: (sourceId: string) => void;
  toggleSourceEnabled: (sourceId: string, enabled: boolean) => void;
  triggerSourceRun: (sourceId: string, region: string, segment: string) => Promise<{ runId: string; createdCount: number }>;
  toggleRunPaused: (runId: string) => void;
  importCsvProspects: (rows: { businessName: string; websiteUrl: string; segment: string; region: string; email?: string }[], licence: string, provenanceNote: string) => Promise<{ ok: boolean; error?: string; count?: number }>;
  confirmProspect: (prospectId: string) => Promise<string | null>;
  rejectProspect: (prospectId: string, reason: string) => Promise<void>;
  snoozeProspect: (prospectId: string, snoozeUntil: string) => Promise<void>;
  verifyWebsiteManual: (prospectId: string, websiteUrl: string, note: string) => Promise<void>;
  mergeProspect: (sourceId: string, targetId: string) => void;
  editProspectField: (prospectId: string, field: 'businessName' | 'websiteUrl' | 'segment' | 'region', value: string) => Promise<void>;
  addManualContact: (prospectId: string, email: string, roleTitle: string, evidenceUrl: string, evidenceExcerpt: string) => Promise<{ ok: boolean; error?: string }>;
  enrollProspectInCampaign: (prospectId: string, campaignId: string) => Promise<{ ok: boolean; error?: string }>;
  activateScoringConfig: (nextConfig: ScoringConfig) => Promise<{ ok: boolean; errors?: string[] }>;
  createCampaign: (input: Omit<Campaign, 'id' | 'createdAt' | 'enrolledCount' | 'status'>, activateNow: boolean) => Promise<Campaign>;
  toggleCampaignStatus: (campaignId: string) => Promise<void>;
  approveMessage: (messageId: string) => Promise<void>;
  editMessageBody: (messageId: string, subject: string, body: string) => Promise<void>;
  rejectMessage: (messageId: string, reason: string) => Promise<void>;
  markMessagePosted: (messageId: string) => Promise<void>;
  runDryRunSend: (messageId: string) => Promise<void>;
  addDncHash: (country: CountryCode, kind: DncHashEntry['kind'], rawValue: string, reason: string, source?: DncHashEntry['source']) => Promise<{ ok: boolean; error?: string }>;
  removeDncHash: (id: string) => Promise<void>;
  submitPrivacyRequest: (input: { country: CountryCode; requestType: PrivacyRequest['requestType']; organizationName: string; contactEmail: string; corporateNumber?: string; details: string; }) => Promise<PrivacyRequest>;
  updatePrivacyRequestStatus: (id: string, status: PrivacyRequest['status']) => Promise<void>;
  processPublicUnsubscribe: (token: string) => Promise<{ ok: boolean; businessName?: string }>;
  processPublicOptIn: (token: string) => Promise<{ ok: boolean; businessName?: string }>;
  resetLeadBotData: () => void;
}

const LeadBotContext = createContext<LeadBotContextValue | null>(null);

async function api(path: string, init?: RequestInit) {
  const res = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) } });
  const text = await res.text();
  let json: any = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  if (!res.ok) throw new Error((json && (json.error || json.message)) || `HTTP ${res.status}`);
  return json;
}

export function LeadBotStoreProvider({ children }: { children: React.ReactNode }) {
  const { pushToast } = useAdminStore();
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<LeadBotWorkspaceState>(() => createInitialLeadBotState());

  const refresh = useCallback(async () => {
    try {
      const country = state.activeCountry;
      const stats = await api(`/api/leadbot/stats?country=${encodeURIComponent(country)}`);
      const prospects = (stats.prospects || []).map(mapProspect);
      const sources = (stats.sources || []).map((s: any) => ({ ...mapSource(s), country }));
      const runs = (stats.runs || []).map(mapRun);
      const messages = (stats.messages || []).map(mapMessage);
      const sender = stats.senderIdentity;
      const scoringConfigs = (stats.scoringConfigs || []).map((c: any) => ({
        version: c.version || 1,
        country: (c.countryCode || country) as CountryCode,
        active: c.status === 'active',
        activatedAt: c.activatedAt || null,
        dimensionCaps: c.config?.dimensionCaps || { fit: 35, signal: 30, reachability: 20, timing: 15 },
        tierThresholds: c.config?.tierThresholds || { A: 84, B: 68, C: 50, D: 32 },
        minConfidenceForAB: c.config?.minConfidenceForAB ?? 0.72,
        freshnessDecayDays: c.config?.freshnessDecayDays || { agingStart: 30, staleStart: 90, agingMultiplier: 0.8, staleMultiplier: 0.5 },
        allowedRegions: [],
        allowedSegments: [],
        queueVerifyBoost: c.config?.queueVerifyBoost ?? 15,
        rules: (c.config?.rules || []).map((r: any) => ({ ...r, label: { ja: r.ruleKey, en: r.ruleKey }, enabled: r.enabled !== false })),
      })) as ScoringConfig[];

      setState((prev) => ({
        ...prev,
        prospects,
        sources,
        runs,
        messages,
        scoringConfigs: scoringConfigs.length ? scoringConfigs : prev.scoringConfigs,
        countrySettings: {
          ...prev.countrySettings,
          [country]: {
            ...prev.countrySettings[country],
            senderIdentity: sender ? {
              country,
              fromName: sender.fromName || '',
              fromEmail: sender.fromEmail || '',
              replyToEmail: sender.replyTo || '',
              physicalAddress: sender.postalAddress || '',
              spfVerified: Boolean(sender.spfOk),
              dkimVerified: Boolean(sender.dkimOk),
              dmarcPolicy: sender.dmarcOk ? 'quarantine' : 'none',
              complete: Boolean(sender.fromEmail && sender.legalName && sender.postalAddress),
            } : prev.countrySettings[country].senderIdentity,
          },
        },
      }));
    } catch (e: any) {
      // Keep seeded state as fallback; surface only once hydrated.
      console.warn('[leadbot] refresh failed', e?.message || e);
    } finally {
      setHydrated(true);
    }
  }, [state.activeCountry]);

  useEffect(() => {
    const t = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(t);
  }, [refresh]);

  const setCountry = useCallback((country: CountryCode) => {
    setState((prev) => ({ ...prev, activeCountry: country }));
  }, []);

  const noop = useCallback(() => {}, []);
  const asyncNoop = useCallback(async () => {}, []);

  const toggleKillSwitch = useCallback((active: boolean) => { pushToast('info', active ? 'Kill switch toggle not wired to API yet' : 'Kill switch toggle not wired to API yet'); }, [pushToast]);
  const approveLegalReview = useCallback((_c: CountryCode, _a: boolean) => { pushToast('info', 'Legal review toggle not wired to API yet'); }, [pushToast]);
  const saveSenderIdentity = useCallback((_c: CountryCode, _s: SenderIdentity) => { pushToast('info', 'Sender identity save not wired to API yet'); }, [pushToast]);
  const saveRetention = useCallback((_c: CountryCode) => { pushToast('info', 'Retention save not wired to API yet'); }, [pushToast]);

  const approveSourceTerms = useCallback(async (sourceId: string) => { pushToast('info', `Terms approval for ${sourceId} not wired yet`); }, [pushToast]);
  const toggleSourceEnabled = useCallback(async (sourceId: string, enabled: boolean) => {
    try { await api('/api/leadbot/sources', { method: 'POST', body: JSON.stringify({ sourceId, action: enabled ? 'enable' : 'pause' }) }); pushToast('success', enabled ? 'Source enabled' : 'Source paused'); await refresh(); }
    catch (e: any) { pushToast('error', e.message); }
  }, [pushToast, refresh]);

  const triggerSourceRun = useCallback(async (sourceId: string) => {
    try { const r = await api('/api/leadbot/sources', { method: 'POST', body: JSON.stringify({ sourceId, action: 'run' }) }); pushToast('success', 'Run queued'); await refresh(); return { runId: r.runId, createdCount: 0 }; }
    catch (e: any) { pushToast('error', e.message); return { runId: '', createdCount: 0 }; }
  }, [pushToast, refresh]);

  const importCsvProspects = useCallback(async () => ({ ok: false, error: 'CSV import not wired to API yet' }), []);
  const confirmProspect = useCallback(async (prospectId: string) => {
    try { await api('/api/leadbot/review', { method: 'POST', body: JSON.stringify({ prospectId, decision: 'confirm' }) }); pushToast('success', 'Prospect confirmed'); await refresh(); return prospectId; }
    catch (e: any) { pushToast('error', e.message); return null; }
  }, [pushToast, refresh]);
  const rejectProspect = useCallback(async (prospectId: string, reason: string) => {
    try { await api('/api/leadbot/review', { method: 'POST', body: JSON.stringify({ prospectId, decision: 'reject', reasonCode: reason }) }); pushToast('info', 'Prospect rejected'); await refresh(); }
    catch (e: any) { pushToast('error', e.message); }
  }, [pushToast, refresh]);
  const snoozeProspect = useCallback(async (prospectId: string, snoozeUntil: string) => {
    try { await api('/api/leadbot/review', { method: 'POST', body: JSON.stringify({ prospectId, decision: 'snooze', snoozeUntil }) }); pushToast('info', 'Prospect snoozed'); await refresh(); }
    catch (e: any) { pushToast('error', e.message); }
  }, [pushToast, refresh]);
  const verifyWebsiteManual = useCallback(async (prospectId: string, websiteUrl: string) => {
    try { await api(`/api/leadbot/prospects?id=${encodeURIComponent(prospectId)}`, { method: 'PATCH', body: JSON.stringify({ primaryDomain: websiteUrl.replace(/^https?:\/\//, '').replace(/\/.*$/, ''), websiteStatus: 'unknown' }) }); pushToast('success', 'Website updated'); await refresh(); }
    catch (e: any) { pushToast('error', e.message); }
  }, [pushToast, refresh]);
  const mergeProspect = useCallback((_s: string, _t: string) => { pushToast('info', 'Merge not wired to API yet'); }, [pushToast]);
  const editProspectField = useCallback(async (prospectId: string, field: string, value: string) => {
    const map: Record<string, string> = { businessName: 'name', websiteUrl: 'primaryDomain', segment: 'segment', region: 'regionCode' };
    try { await api(`/api/leadbot/prospects?id=${encodeURIComponent(prospectId)}`, { method: 'PATCH', body: JSON.stringify({ [map[field] || field]: field === 'websiteUrl' ? value.replace(/^https?:\/\//, '').replace(/\/.*$/, '') : value }) }); pushToast('success', 'Saved'); await refresh(); }
    catch (e: any) { pushToast('error', e.message); }
  }, [pushToast, refresh]);
  const addManualContact = useCallback(async () => ({ ok: false, error: 'Manual contact add not wired to API yet' }), []);
  const enrollProspectInCampaign = useCallback(async () => ({ ok: false, error: 'Enroll not wired to API yet' }), []);
  const activateScoringConfig = useCallback(async (nextConfig: ScoringConfig) => {
    pushToast('info', 'Scoring activation wiring pending');
    return { ok: false, errors: ['Not wired to API yet'] };
  }, [pushToast]);
  const createCampaign = useCallback(async (input: any) => { pushToast('info', 'Campaign create not wired to API yet'); return { id: 'pending', status: 'draft', createdAt: '', enrolledCount: 0, ...input } as Campaign; }, [pushToast]);
  const toggleCampaignStatus = useCallback(async (campaignId: string) => {
    try { const c = state.campaigns.find((x) => x.id === campaignId); await api(`/api/leadbot/campaigns?id=${encodeURIComponent(campaignId)}`, { method: 'PATCH', body: JSON.stringify({ action: c?.status === 'active' ? 'pause' : 'activate' }) }); await refresh(); } catch (e: any) { pushToast('error', e.message); }
  }, [pushToast, refresh, state.campaigns]);
  const approveMessage = useCallback(async (messageId: string) => { try { await api(`/api/leadbot/messages?id=${encodeURIComponent(messageId)}`, { method: 'PATCH', body: JSON.stringify({ action: 'approve' }) }); pushToast('success', 'Message approved'); await refresh(); } catch (e: any) { pushToast('error', e.message); } }, [pushToast, refresh]);
  const editMessageBody = useCallback(async (messageId: string, subject: string, body: string) => { try { await api(`/api/leadbot/messages?id=${encodeURIComponent(messageId)}`, { method: 'PATCH', body: JSON.stringify({ subject, body }) }); pushToast('success', 'Saved'); await refresh(); } catch (e: any) { pushToast('error', e.message); } }, [pushToast, refresh]);
  const rejectMessage = useCallback(async (messageId: string, reason: string) => { try { await api(`/api/leadbot/messages?id=${encodeURIComponent(messageId)}`, { method: 'PATCH', body: JSON.stringify({ action: 'reject', reason }) }); pushToast('info', 'Message rejected'); await refresh(); } catch (e: any) { pushToast('error', e.message); } }, [pushToast, refresh]);
  const markMessagePosted = useCallback(async (_id: string) => { pushToast('info', 'Mark-posted not wired to API yet'); }, [pushToast]);
  const runDryRunSend = useCallback(async (_id: string) => { pushToast('info', 'Dry-run send is handled by the worker tick'); }, [pushToast]);
  const addDncHash = useCallback(async (country: CountryCode, kind: DncHashEntry['kind'], rawValue: string, reason: string) => {
    try { await api('/api/leadbot/dnc', { method: 'POST', body: JSON.stringify({ countryCode: country, email: rawValue, domain: rawValue, reason, scope: kind === 'domain' ? 'domain_exact' : 'email_exact' }) }); pushToast('success', 'DNC entry added'); await refresh(); return { ok: true }; } catch (e: any) { pushToast('error', e.message); return { ok: false, error: e.message }; }
  }, [pushToast, refresh]);
  const removeDncHash = useCallback(async (id: string) => { try { await api(`/api/leadbot/dnc?id=${encodeURIComponent(id)}`, { method: 'DELETE' }); pushToast('info', 'DNC entry removed'); await refresh(); } catch (e: any) { pushToast('error', e.message); } }, [pushToast, refresh]);
  const submitPrivacyRequest = useCallback(async (input: any) => { try { const r = await api('/api/leadbot/privacy-requests', { method: 'POST', body: JSON.stringify(input) }); pushToast('success', 'Privacy request recorded'); await refresh(); return r as PrivacyRequest; } catch (e: any) { pushToast('error', e.message); throw e; } }, [pushToast, refresh]);
  const updatePrivacyRequestStatus = useCallback(async (_id: string, _status: PrivacyRequest['status']) => { pushToast('info', 'Privacy status update not wired to API yet'); }, [pushToast]);
  const processPublicUnsubscribe = useCallback(async (token: string) => { try { const r = await api('/api/leadbot/public/unsubscribe', { method: 'POST', body: JSON.stringify({ token }) }); return { ok: true, businessName: r.businessName }; } catch { return { ok: false }; } }, []);
  const processPublicOptIn = useCallback(async (token: string) => { try { const r = await api('/api/leadbot/public/optin', { method: 'POST', body: JSON.stringify({ token }) }); return { ok: true, businessName: r.businessName }; } catch { return { ok: false }; } }, []);
  const resetLeadBotData = useCallback(() => { setState(createInitialLeadBotState()); }, []);

  const value = useMemo<LeadBotContextValue>(() => ({
    hydrated, state, refresh, setCountry, toggleKillSwitch, approveLegalReview, saveSenderIdentity, saveRetention,
    approveSourceTerms, toggleSourceEnabled, triggerSourceRun, toggleRunPaused: noop as any, importCsvProspects,
    confirmProspect, rejectProspect, snoozeProspect, verifyWebsiteManual, mergeProspect, editProspectField,
    addManualContact, enrollProspectInCampaign, activateScoringConfig, createCampaign, toggleCampaignStatus,
    approveMessage, editMessageBody, rejectMessage, markMessagePosted, runDryRunSend, addDncHash, removeDncHash,
    submitPrivacyRequest, updatePrivacyRequestStatus, processPublicUnsubscribe, processPublicOptIn, resetLeadBotData,
  }), [hydrated, state, refresh, setCountry, toggleKillSwitch, approveLegalReview, saveSenderIdentity, saveRetention, approveSourceTerms, toggleSourceEnabled, triggerSourceRun, importCsvProspects, confirmProspect, rejectProspect, snoozeProspect, verifyWebsiteManual, mergeProspect, editProspectField, addManualContact, enrollProspectInCampaign, activateScoringConfig, createCampaign, toggleCampaignStatus, approveMessage, editMessageBody, rejectMessage, markMessagePosted, runDryRunSend, addDncHash, removeDncHash, submitPrivacyRequest, updatePrivacyRequestStatus, processPublicUnsubscribe, processPublicOptIn, resetLeadBotData, noop]);

  return <LeadBotContext.Provider value={value}>{children}</LeadBotContext.Provider>;
}

export function useLeadBotStore() {
  const ctx = useContext(LeadBotContext);
  if (!ctx) throw new Error('useLeadBotStore must be used inside LeadBotStoreProvider');
  return ctx;
}
