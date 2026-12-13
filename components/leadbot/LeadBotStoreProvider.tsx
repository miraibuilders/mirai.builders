'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import { useLocale } from '@/components/providers/LocaleProvider';
import type { AdminRole, LeadPain, LeadSegment } from '@/lib/admin/types';
import {
  buildRawEml,
  isPersonalNameLikeLocalPart,
  isSenderIdentityComplete,
  renderEmailTemplate,
  rescoreProspect,
  validateScoringConfig,
} from '@/lib/leadbot/scoring';
import { createInitialLeadBotState } from '@/lib/leadbot/seed';
import type {
  Campaign,
  CountryCode,
  DncHashEntry,
  LeadBotWorkspaceState,
  OutboundMessage,
  PrivacyRequest,
  Prospect,
  ScoringConfig,
  SenderIdentity,
} from '@/lib/leadbot/types';

const LEADBOT_STATE_KEY = 'mirai_leadbot_state_v1';

function nowJst(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} ${hh}:${mm} JST`;
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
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
  setCountry: (country: CountryCode) => void;
  toggleKillSwitch: (active: boolean, reason?: string) => void;
  approveLegalReview: (country: CountryCode, approved: boolean, note?: string) => void;
  saveSenderIdentity: (country: CountryCode, sender: SenderIdentity) => void;
  saveRetention: (
    country: CountryCode,
    prospectDays: number,
    sendLogDays: number,
    suppressionDays: number
  ) => void;
  approveSourceTerms: (sourceId: string) => void;
  toggleSourceEnabled: (sourceId: string, enabled: boolean) => void;
  triggerSourceRun: (sourceId: string, region: string, segment: string) => { runId: string; createdCount: number };
  toggleRunPaused: (runId: string) => void;
  importCsvProspects: (
    rows: { businessName: string; websiteUrl: string; segment: string; region: string; email?: string }[],
    licence: string,
    provenanceNote: string
  ) => { ok: boolean; error?: string; count?: number };
  confirmProspect: (prospectId: string) => string | null;
  rejectProspect: (prospectId: string, reason: string) => void;
  snoozeProspect: (prospectId: string, snoozeUntil: string) => void;
  verifyWebsiteManual: (prospectId: string, websiteUrl: string, note: string) => void;
  mergeProspect: (sourceId: string, targetId: string) => void;
  editProspectField: (prospectId: string, field: 'businessName' | 'websiteUrl' | 'segment' | 'region', value: string) => void;
  addManualContact: (
    prospectId: string,
    email: string,
    roleTitle: string,
    evidenceUrl: string,
    evidenceExcerpt: string
  ) => { ok: boolean; error?: string };
  enrollProspectInCampaign: (prospectId: string, campaignId: string) => { ok: boolean; error?: string };
  activateScoringConfig: (nextConfig: ScoringConfig) => { ok: boolean; errors?: string[] };
  createCampaign: (
    input: Omit<Campaign, 'id' | 'createdAt' | 'enrolledCount' | 'status'>,
    activateNow: boolean
  ) => Campaign;
  toggleCampaignStatus: (campaignId: string) => void;
  approveMessage: (messageId: string) => void;
  editMessageBody: (messageId: string, subject: string, body: string) => void;
  rejectMessage: (messageId: string, reason: string) => void;
  markMessagePosted: (messageId: string) => void;
  runDryRunSend: (messageId: string) => void;
  addDncHash: (
    country: CountryCode,
    kind: DncHashEntry['kind'],
    rawValue: string,
    reason: string,
    source?: DncHashEntry['source']
  ) => { ok: boolean; error?: string };
  removeDncHash: (id: string) => void;
  submitPrivacyRequest: (input: {
    country: CountryCode;
    requestType: PrivacyRequest['requestType'];
    organizationName: string;
    contactEmail: string;
    corporateNumber?: string;
    details: string;
  }) => PrivacyRequest;
  updatePrivacyRequestStatus: (id: string, status: PrivacyRequest['status']) => void;
  processPublicUnsubscribe: (token: string) => { ok: boolean; businessName?: string };
  processPublicOptIn: (token: string) => { ok: boolean; businessName?: string };
  resetLeadBotData: () => void;
}

const LeadBotContext = createContext<LeadBotContextValue | null>(null);

export function LeadBotStoreProvider({ children }: { children: React.ReactNode }) {
  const { user, createLead, pushToast } = useAdminStore();
  const { locale } = useLocale();
  const [hydrated, setHydrated] = useState(false);
  const [state, setState] = useState<LeadBotWorkspaceState>(() => createInitialLeadBotState());

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(LEADBOT_STATE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as LeadBotWorkspaceState;
          if (parsed && parsed.countrySettings && Array.isArray(parsed.prospects)) {
            setState(parsed);
          }
        }
      } catch {
        // Ignore malformed localStorage
      }
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(LEADBOT_STATE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota restrictions
    }
  }, [state, hydrated]);

  const setCountry = useCallback((country: CountryCode) => {
    setState((prev) => ({ ...prev, activeCountry: country }));
  }, []);

  const toggleKillSwitch = useCallback(
    (active: boolean, reason = '') => {
      setState((prev) => ({
        ...prev,
        killSwitchActive: active,
        killSwitchReason: active ? reason || 'Operator emergency pause' : '',
      }));
      pushToast(active ? 'error' : 'success', active ? 'Global kill switch activated' : 'Global kill switch cleared');
    },
    [pushToast]
  );

  const approveLegalReview = useCallback(
    (country: CountryCode, approved: boolean, note?: string) => {
      setState((prev) => {
        const current = prev.countrySettings[country];
        return {
          ...prev,
          countrySettings: {
            ...prev.countrySettings,
            [country]: {
              ...current,
              legalReviewApproved: approved,
              legalReviewDate: approved ? new Date().toISOString().slice(0, 10) : null,
              legalReviewNote: note ?? current.legalReviewNote,
              emailBlocked: !approved,
            },
          },
        };
      });
      pushToast(approved ? 'success' : 'info', approved ? `${country} legal review approved` : `${country} legal hold enabled`);
    },
    [pushToast]
  );

  const saveSenderIdentity = useCallback(
    (country: CountryCode, sender: SenderIdentity) => {
      const complete = isSenderIdentityComplete(sender);
      setState((prev) => ({
        ...prev,
        countrySettings: {
          ...prev.countrySettings,
          [country]: {
            ...prev.countrySettings[country],
            senderIdentity: { ...sender, country, complete },
          },
        },
      }));
      pushToast('success', `${country} sender identity saved`);
    },
    [pushToast]
  );

  const saveRetention = useCallback(
    (country: CountryCode, prospectDays: number, sendLogDays: number, suppressionDays: number) => {
      setState((prev) => ({
        ...prev,
        countrySettings: {
          ...prev.countrySettings,
          [country]: {
            ...prev.countrySettings[country],
            retentionDaysProspect: prospectDays,
            retentionDaysSendLog: sendLogDays,
            retentionDaysSuppression: suppressionDays,
          },
        },
      }));
      pushToast('success', `${country} retention policy saved`);
    },
    [pushToast]
  );

  const approveSourceTerms = useCallback(
    (sourceId: string) => {
      setState((prev) => ({
        ...prev,
        sources: prev.sources.map((s) =>
          s.id === sourceId
            ? { ...s, termsApproved: true, termsChanged: false, termsAgeDays: 0 }
            : s
        ),
      }));
      pushToast('success', 'Source terms approved');
    },
    [pushToast]
  );

  const toggleSourceEnabled = useCallback(
    (sourceId: string, enabled: boolean) => {
      setState((prev) => ({
        ...prev,
        sources: prev.sources.map((s) => (s.id === sourceId ? { ...s, enabled } : s)),
      }));
      pushToast('info', enabled ? 'Source enabled' : 'Source paused');
    },
    [pushToast]
  );

  const triggerSourceRun = useCallback(
    (sourceId: string, region: string, segment: string) => {
      const runId = `run-${Date.now().toString(36)}`;
      const prospectId = `prs-run-${Date.now().toString(36)}`;
      const createdCount = 2;

      setState((prev) => {
        const source = prev.sources.find((s) => s.id === sourceId);
        if (!source) return prev;
        const stamp = nowJst();
        const isDe = source.country === 'DE';
        const sampleProspect: Prospect = {
          id: prospectId,
          country: source.country,
          businessName: isDe
            ? `Nordwerk Technik GmbH (${region})`
            : `信濃精密テクノロジー株式会社 (${region})`,
          corporateNumber: isDe ? `HRB-${Math.floor(100000 + Math.random() * 899999)}` : '6100001044812',
          domain: isDe ? 'nordwerk-technik.de' : 'shinano-prec.co.jp',
          websiteUrl: isDe ? 'https://nordwerk-technik.de' : 'https://shinano-prec.co.jp',
          segment,
          region,
          status: 'discovered',
          lane: 'verify',
          tier: 'A',
          provisional: true,
          score: 85,
          sortKey: 100,
          confidence: 0.69,
          websiteStatus: 'unverified',
          sourceName: source.name,
          discoveredAt: stamp,
          observationSentence: {
            ja: `${source.name} より新規検出された法人レコードです。公式WebのセキュリティヘッダーとTLS設定の確認待ちです。`,
            en: `Newly discovered record from ${source.name}; domain TLS and security headers queued for verification.`,
          },
          lockedFields: [],
          dncState: 'clear',
          dimensions: { fit: 30, signal: 25, reachability: 15, timing: 15 },
          ruleHits: [
            {
              id: `rh-${runId}-1`,
              ruleKey: 'size_midmarket_fit',
              dimension: 'fit',
              label: { ja: '従業員規模30〜250名・主要セグメント適合', en: 'SME headcount fit (30–250 staff)' },
              points: 30,
              decayClass: 'fresh',
              decayMultiplier: 1,
              observedAt: stamp.slice(0, 10),
            },
            {
              id: `rh-${runId}-2`,
              ruleKey: 'missing_security_headers',
              dimension: 'signal',
              label: { ja: 'HSTS/CSPヘッダー未設定候補', en: 'Potential header / TLS hardening opportunity' },
              points: 25,
              decayClass: 'fresh',
              decayMultiplier: 1,
              observedAt: stamp.slice(0, 10),
            },
          ],
          unknowns: [
            {
              id: `unk-${runId}`,
              field: 'websiteUrl',
              label: { ja: '公式ドメイン手動確認', en: 'Verify official corporate website' },
              potentialPoints: 10,
              howToVerify: {
                ja: '法人番号と住所の一致を確認し「Verify website」を実行してください。',
                en: 'Confirm registry address matches website footer and mark verified.',
              },
              resolved: false,
            },
          ],
          evidences: [
            {
              id: `ev-${runId}`,
              kind: 'source_record',
              title: { ja: `${source.name} 抽出レコード`, en: `${source.name} sync payload` },
              excerpt: `${region} / ${segment} — newly discovered by run ${runId}`,
              observedAt: stamp.slice(0, 10),
              licence: source.licence,
            },
          ],
          provenance: [
            {
              field: 'businessName',
              label: { ja: '法人名', en: 'Business name' },
              value: isDe ? `Nordwerk Technik GmbH (${region})` : `信濃精密テクノロジー株式会社 (${region})`,
              sourceName: source.name,
              fetchedAt: stamp,
              licence: source.licence,
              termsVersion: source.termsVersion,
              locked: false,
            },
          ],
          websiteFindings: [],
          contacts: [
            {
              id: `ct-${runId}`,
              email: isDe ? 'info@nordwerk-technik.de' : 'info@shinano-prec.co.jp',
              roleTitle: 'General Info Desk',
              salutation: isDe ? 'Nordwerk Technik Team' : '信濃精密テクノロジー株式会社 御中',
              evidenceExcerpt: 'Official inquiry contact found in registry listing',
              evidenceUrl: isDe ? 'https://nordwerk-technik.de/contact' : 'https://shinano-prec.co.jp/contact',
              consentBasis: 'published_business_address',
              addedBy: 'bot',
              verifiedAt: stamp.slice(0, 10),
              dncBlocked: false,
            },
          ],
          timeline: [
            {
              id: `tl-${runId}`,
              kind: 'discovered',
              actor: source.name,
              occurredAt: stamp,
              summary: {
                ja: `ソース実行 (${region} × ${segment}) で新規検出`,
                en: `Discovered in ${region} × ${segment} source run`,
              },
            },
          ],
          enrolledCampaignIds: [],
        };

        return {
          ...prev,
          sources: prev.sources.map((s) =>
            s.id === sourceId
              ? {
                  ...s,
                  lastRunAt: 'just now',
                  newCount: s.newCount + createdCount,
                  quotaUsed: s.quotaUsed + 12,
                }
              : s
          ),
          runs: [
            {
              id: runId,
              country: source.country,
              sourceId,
              sourceName: source.name,
              region,
              segment,
              status: 'completed',
              circuitState: source.circuitState,
              createdCount,
              updatedCount: 3,
              errorCount: 0,
              startedAt: stamp,
              finishedAt: stamp,
            },
            ...prev.runs,
          ],
          prospects: [sampleProspect, ...prev.prospects],
        };
      });
      pushToast('success', `Source run completed (created=${createdCount})`);
      return { runId, createdCount };
    },
    [pushToast]
  );

  const toggleRunPaused = useCallback(
    (runId: string) => {
      setState((prev) => ({
        ...prev,
        runs: prev.runs.map((r) =>
          r.id === runId ? { ...r, status: r.status === 'paused' ? 'running' : 'paused' } : r
        ),
      }));
      pushToast('info', 'Run status updated');
    },
    [pushToast]
  );

  const importCsvProspects = useCallback(
    (
      rows: { businessName: string; websiteUrl: string; segment: string; region: string; email?: string }[],
      licence: string,
      provenanceNote: string
    ) => {
      if (!licence.trim() || !provenanceNote.trim()) {
        return { ok: false, error: 'Licence and provenance note are both required for CSV imports.' };
      }
      if (rows.length === 0) {
        return { ok: false, error: 'No valid rows found in CSV payload.' };
      }
      const stamp = nowJst();
      const country = state.activeCountry;
      const runId = `run-csv-${Date.now().toString(36)}`;

      const created: Prospect[] = rows.map((row, idx) => {
        const cleanDomain = row.websiteUrl.replace(/^https?:\/\//i, '').split('/')[0] || '';
        const roleOk = row.email && !isPersonalNameLikeLocalPart(row.email);
        return {
          id: `prs-csv-${Date.now().toString(36)}-${idx}`,
          country,
          businessName: row.businessName.trim(),
          corporateNumber: `CSV-${1000 + idx}`,
          domain: cleanDomain,
          websiteUrl: row.websiteUrl.trim(),
          segment: row.segment || 'manufacturing',
          region: row.region || 'Tokyo (関東)',
          status: 'discovered',
          lane: cleanDomain ? 'normal' : 'verify',
          tier: 'B',
          provisional: false,
          score: 72,
          sortKey: 72,
          confidence: 0.78,
          websiteStatus: cleanDomain ? 'unverified' : 'no_site',
          sourceName: 'Manual Trade Directory CSV',
          discoveredAt: stamp,
          observationSentence: {
            ja: `CSVインポート (${provenanceNote}) より登録。`,
            en: `Imported via operator CSV (${provenanceNote}).`,
          },
          lockedFields: [],
          dncState: 'clear',
          dimensions: { fit: 28, signal: 18, reachability: roleOk ? 16 : 10, timing: 10 },
          ruleHits: [],
          unknowns: [],
          evidences: [
            {
              id: `ev-csv-${idx}`,
              kind: 'source_record',
              title: { ja: 'CSVインポート出典記録', en: 'CSV import provenance' },
              excerpt: provenanceNote.trim(),
              observedAt: stamp.slice(0, 10),
              licence: licence.trim(),
            },
          ],
          provenance: [
            {
              field: 'businessName',
              label: { ja: '法人名', en: 'Business name' },
              value: row.businessName.trim(),
              sourceName: 'Manual Trade Directory CSV',
              fetchedAt: stamp,
              licence: licence.trim(),
              termsVersion: provenanceNote.trim(),
              locked: false,
            },
          ],
          websiteFindings: [],
          contacts: roleOk && row.email
            ? [
                {
                  id: `ct-csv-${idx}`,
                  email: row.email.trim(),
                  roleTitle: 'Imported Role Desk',
                  salutation: `${row.businessName.trim()} 御中`,
                  evidenceExcerpt: provenanceNote.trim(),
                  evidenceUrl: row.websiteUrl.trim() || 'csv://operator-upload',
                  consentBasis: 'published_business_address',
                  addedBy: 'operator',
                  verifiedAt: stamp.slice(0, 10),
                  dncBlocked: false,
                },
              ]
            : [],
          timeline: [
            {
              id: `tl-csv-${idx}`,
              kind: 'discovered',
              actor: user?.name ?? 'Operator',
              occurredAt: stamp,
              summary: { ja: `CSVインポート (${licence})`, en: `CSV import (${licence})` },
            },
          ],
          enrolledCampaignIds: [],
        };
      });

      setState((prev) => ({
        ...prev,
        runs: [
          {
            id: runId,
            country,
            sourceId: 'src-csv-jp',
            sourceName: 'Manual Trade Directory CSV',
            region: rows[0]?.region || 'Multi-region',
            segment: rows[0]?.segment || 'mixed',
            status: 'completed',
            circuitState: 'closed',
            createdCount: created.length,
            updatedCount: 0,
            errorCount: 0,
            startedAt: stamp,
            finishedAt: stamp,
          },
          ...prev.runs,
        ],
        prospects: [...created, ...prev.prospects],
      }));

      pushToast('success', `Imported ${created.length} CSV prospect(s)`);
      return { ok: true, count: created.length };
    },
    [pushToast, state.activeCountry, user?.name]
  );

  const confirmProspect = useCallback(
    (prospectId: string): string | null => {
      const target = state.prospects.find((p) => p.id === prospectId);
      if (!target) return null;

      let linkedLeadId = target.crmLeadId ?? null;
      if (!linkedLeadId) {
        const validSegments: LeadSegment[] = [
          'manufacturing',
          'professional_office',
          'logistics',
          'healthcare',
          'retail_ec',
          'saas_b2b',
        ];
        const mappedSegment: LeadSegment = validSegments.includes(target.segment as LeadSegment)
          ? (target.segment as LeadSegment)
          : 'manufacturing';
        const pain: LeadPain = target.score >= 82 ? 'security_risk' : 'legacy_system';
        const createdLead = createLead({
          company: target.businessName,
          websiteUrl: target.websiteUrl,
          segment: mappedSegment,
          score: target.score,
          stage: 'new',
          pain,
          reachability: target.contacts.length > 0 ? 'direct_email' : 'web_form',
          sizeProxy: '50',
          nextStep: 'Review Lead Bot evidence & send security check offer',
          nextDate: addDaysIso(2),
          contactName: target.contacts[0]?.roleTitle ?? 'General Inquiry',
          contactEmail: target.contacts[0]?.email ?? '',
          contactPhone: '',
          note: locale === 'ja' ? target.observationSentence.ja : target.observationSentence.en,
        });
        linkedLeadId = createdLead.id;
      }

      const stamp = nowJst();
      setState((prev) => ({
        ...prev,
        prospects: prev.prospects.map((p) =>
          p.id === prospectId
            ? {
                ...p,
                status: 'confirmed',
                crmLeadId: linkedLeadId!,
                timeline: [
                  {
                    id: `tl-cf-${Date.now().toString(36)}`,
                    kind: 'review',
                    actor: user?.name ?? 'Editor',
                    occurredAt: stamp,
                    summary: {
                      ja: `レビュー承認しCRMへ登録 (${linkedLeadId})`,
                      en: `Confirmed and promoted to CRM (${linkedLeadId})`,
                    },
                  },
                  ...p.timeline,
                ],
              }
            : p
        ),
      }));

      pushToast('success', `Confirmed ${target.businessName} → CRM`);
      return linkedLeadId;
    },
    [createLead, locale, pushToast, state.prospects, user?.name]
  );

  const rejectProspect = useCallback(
    (prospectId: string, reason: string) => {
      const stamp = nowJst();
      setState((prev) => ({
        ...prev,
        prospects: prev.prospects.map((p) =>
          p.id === prospectId
            ? {
                ...p,
                status: 'rejected',
                rejectReason: reason,
                timeline: [
                  {
                    id: `tl-rj-${Date.now().toString(36)}`,
                    kind: 'review',
                    actor: user?.name ?? 'Editor',
                    occurredAt: stamp,
                    summary: { ja: `却下: ${reason}`, en: `Rejected: ${reason}` },
                  },
                  ...p.timeline,
                ],
              }
            : p
        ),
      }));
      pushToast('info', 'Prospect rejected');
    },
    [pushToast, user?.name]
  );

  const snoozeProspect = useCallback(
    (prospectId: string, snoozeUntil: string) => {
      const stamp = nowJst();
      setState((prev) => ({
        ...prev,
        prospects: prev.prospects.map((p) =>
          p.id === prospectId
            ? {
                ...p,
                status: 'snoozed',
                snoozeUntil,
                timeline: [
                  {
                    id: `tl-sn-${Date.now().toString(36)}`,
                    kind: 'review',
                    actor: user?.name ?? 'Editor',
                    occurredAt: stamp,
                    summary: { ja: `スヌーズ設定: ${snoozeUntil}`, en: `Snoozed until ${snoozeUntil}` },
                  },
                  ...p.timeline,
                ],
              }
            : p
        ),
      }));
      pushToast('info', `Snoozed until ${snoozeUntil}`);
    },
    [pushToast, user?.name]
  );

  const verifyWebsiteManual = useCallback(
    (prospectId: string, websiteUrl: string, note: string) => {
      const stamp = nowJst();
      const domain = websiteUrl.replace(/^https?:\/\//i, '').split('/')[0] || '';
      setState((prev) => {
        const activeConfig = prev.scoringConfigs.find(
          (c) => c.country === prev.activeCountry && c.active
        );
        return {
          ...prev,
          prospects: prev.prospects.map((p) => {
            if (p.id !== prospectId) return p;
            const updated: Prospect = {
              ...p,
              websiteUrl: websiteUrl.trim(),
              domain,
              websiteStatus: 'verified',
              lane: 'normal',
              confidence: Math.max(p.confidence, 0.9),
              lockedFields: Array.from(new Set([...p.lockedFields, 'websiteUrl'])),
              unknowns: p.unknowns.map((u) =>
                u.field === 'websiteUrl' ? { ...u, resolved: true } : u
              ),
              provenance: [
                {
                  field: 'websiteUrl',
                  label: { ja: '公式Webサイト', en: 'Website URL' },
                  value: websiteUrl.trim(),
                  sourceName: 'Manual Operator Search Check',
                  fetchedAt: stamp,
                  licence: 'Operator Verified',
                  termsVersion: 'Manual',
                  locked: true,
                },
                ...p.provenance.filter((pr) => pr.field !== 'websiteUrl'),
              ],
              websiteFindings: [
                {
                  id: `wf-man-${Date.now().toString(36)}`,
                  category: 'tls',
                  severity: 'info',
                  title: { ja: 'オペレーター手動確認済み', en: 'Manual website verification logged' },
                  detail: { ja: note || '企業ドメインと法人情報の一致を確認済み。', en: note || 'Verified corporate website match.' },
                  evidenceUrl: websiteUrl.trim(),
                  checkedAt: stamp,
                },
                ...p.websiteFindings,
              ],
              timeline: [
                {
                  id: `tl-vw-${Date.now().toString(36)}`,
                  kind: 'website_check',
                  actor: user?.name ?? 'Editor',
                  occurredAt: stamp,
                  summary: { ja: `Web手動検証完了: ${websiteUrl}`, en: `Verified website manually: ${websiteUrl}` },
                },
                ...p.timeline,
              ],
            };
            if (activeConfig) {
              const rescored = rescoreProspect(updated, activeConfig);
              return { ...updated, ...rescored };
            }
            return { ...updated, provisional: false };
          }),
        };
      });
      pushToast('success', 'Website verified and locked');
    },
    [pushToast, user?.name]
  );

  const mergeProspect = useCallback(
    (sourceId: string, targetId: string) => {
      if (sourceId === targetId) return;
      const stamp = nowJst();
      setState((prev) => ({
        ...prev,
        prospects: prev.prospects.map((p) => {
          if (p.id === sourceId) {
            return {
              ...p,
              status: 'merged',
              mergedIntoId: targetId,
              timeline: [
                {
                  id: `tl-mg-${Date.now().toString(36)}`,
                  kind: 'review',
                  actor: user?.name ?? 'Editor',
                  occurredAt: stamp,
                  summary: { ja: `重複統合先: ${targetId}`, en: `Merged into ${targetId}` },
                },
                ...p.timeline,
              ],
            };
          }
          return p;
        }),
      }));
      pushToast('success', 'Duplicate merged cleanly');
    },
    [pushToast, user?.name]
  );

  const editProspectField = useCallback(
    (prospectId: string, field: 'businessName' | 'websiteUrl' | 'segment' | 'region', value: string) => {
      const stamp = nowJst();
      setState((prev) => ({
        ...prev,
        prospects: prev.prospects.map((p) => {
          if (p.id !== prospectId) return p;
          const next = {
            ...p,
            [field]: value.trim(),
            lockedFields: Array.from(new Set([...p.lockedFields, field])),
            provenance: [
              {
                field,
                label: { ja: field, en: field },
                value: value.trim(),
                sourceName: `Operator Lock (${user?.name ?? 'Editor'})`,
                fetchedAt: stamp,
                licence: 'Operator Override',
                termsVersion: 'Locked',
                locked: true,
              },
              ...p.provenance.filter((pr) => pr.field !== field),
            ],
          };
          if (field === 'websiteUrl') {
            next.domain = value.trim().replace(/^https?:\/\//i, '').split('/')[0] || '';
          }
          return next;
        }),
      }));
      pushToast('success', `Locked field ${field}`);
    },
    [pushToast, user?.name]
  );

  const addManualContact = useCallback(
    (
      prospectId: string,
      email: string,
      roleTitle: string,
      evidenceUrl: string,
      evidenceExcerpt: string
    ) => {
      const trimmed = email.trim().toLowerCase();
      if (!trimmed.includes('@')) {
        return { ok: false, error: 'Enter a valid email address.' };
      }
      if (isPersonalNameLikeLocalPart(trimmed)) {
        return {
          ok: false,
          error: 'Personal-name email local parts (e.g. taro.yamada@) are rejected. Use role-based addresses like info@, security@, or contact@.',
        };
      }
      const stamp = nowJst();
      setState((prev) => ({
        ...prev,
        prospects: prev.prospects.map((p) =>
          p.id === prospectId
            ? {
                ...p,
                contacts: [
                  {
                    id: `ct-${Date.now().toString(36)}`,
                    email: trimmed,
                    roleTitle: roleTitle.trim() || 'Role Inbox',
                    salutation: `${p.businessName} ${roleTitle.trim() || 'ご担当者様'}`,
                    evidenceExcerpt: evidenceExcerpt.trim() || 'Added manually by operator',
                    evidenceUrl: evidenceUrl.trim() || p.websiteUrl || 'manual://operator',
                    consentBasis: 'operator_verified',
                    addedBy: 'operator',
                    verifiedAt: stamp.slice(0, 10),
                    dncBlocked: false,
                  },
                  ...p.contacts,
                ],
                unknowns: p.unknowns.map((u) =>
                  u.field === 'contactEmail' ? { ...u, resolved: true } : u
                ),
              }
            : p
        ),
      }));
      pushToast('success', 'Role-based contact added');
      return { ok: true };
    },
    [pushToast]
  );

  const enrollProspectInCampaign = useCallback(
    (prospectId: string, campaignId: string) => {
      const prospect = state.prospects.find((p) => p.id === prospectId);
      const campaign = state.campaigns.find((c) => c.id === campaignId);
      if (!prospect || !campaign) return { ok: false, error: 'Prospect or campaign not found.' };
      if (state.killSwitchActive) {
        return { ok: false, error: 'Global kill switch is active. Clear kill switch before enrolling.' };
      }
      if (prospect.dncState !== 'clear') {
        return { ok: false, error: `Blocked by DNC state (${prospect.dncState}).` };
      }
      if (state.countrySettings[prospect.country].emailBlocked && campaign.steps[0]?.channel === 'email') {
        return { ok: false, error: `Email blocked for ${prospect.country} until legal review.` };
      }
      if (prospect.contacts.length === 0) {
        return { ok: false, error: 'No verified role-based contact available.' };
      }

      const sender = state.countrySettings[prospect.country].senderIdentity;
      const firstStep = campaign.steps[0];
      const msgId = `msg-${Date.now().toString(36)}`;
      const optoutUrl = `https://mirailab.jp/u/tok-${prospect.id}`;
      const body = renderEmailTemplate(firstStep.body, prospect, sender, locale, optoutUrl);
      const subject = renderEmailTemplate(firstStep.subject, prospect, sender, locale, optoutUrl);
      const stamp = nowJst();

      const newMsg: OutboundMessage = {
        id: msgId,
        country: prospect.country,
        campaignId: campaign.id,
        campaignName: campaign.name,
        prospectId: prospect.id,
        prospectName: prospect.businessName,
        recipientEmail: prospect.contacts[0].email,
        channel: firstStep.channel,
        status: 'pending_review',
        approvalMode: 'pending',
        scheduledFor: `${addDaysIso(1)} 10:00 JST`,
        subject,
        renderedBody: body,
        rawEml: buildRawEml({
          fromName: sender.fromName,
          fromEmail: sender.fromEmail || 'outreach@mirailab.jp',
          toEmail: prospect.contacts[0].email,
          replyTo: sender.replyToEmail || 'kenji@mirailab.jp',
          subject,
          body,
          optoutUrl,
          messageId: msgId,
          sentAt: stamp,
        }),
        headersJson: {
          From: `${sender.fromName} <${sender.fromEmail || 'outreach@mirailab.jp'}>`,
          To: prospect.contacts[0].email,
          'List-Unsubscribe': `<${optoutUrl}>`,
        },
        gateDecisionJson: {
          allowed: true,
          checks: [
            { name: 'dnc_hash_lookup', passed: true, detail: 'Clear' },
            { name: 'role_based_recipient', passed: true, detail: prospect.contacts[0].email },
          ],
        },
        consentRecord: {
          basis: prospect.contacts[0].consentBasis,
          sourceUrl: prospect.contacts[0].evidenceUrl,
          verifiedAt: prospect.contacts[0].verifiedAt,
        },
        events: [
          { id: `ev-${msgId}`, type: 'queued', at: stamp, note: `Enrolled in ${campaign.name}` },
        ],
      };

      setState((prev) => ({
        ...prev,
        prospects: prev.prospects.map((p) =>
          p.id === prospectId
            ? {
                ...p,
                enrolledCampaignIds: Array.from(new Set([...p.enrolledCampaignIds, campaignId])),
                timeline: [
                  {
                    id: `tl-enr-${Date.now().toString(36)}`,
                    kind: 'enrolled',
                    actor: user?.name ?? 'Editor',
                    occurredAt: stamp,
                    summary: { ja: `キャンペーン登録: ${campaign.name}`, en: `Enrolled in ${campaign.name}` },
                  },
                  ...p.timeline,
                ],
              }
            : p
        ),
        campaigns: prev.campaigns.map((c) =>
          c.id === campaignId ? { ...c, enrolledCount: c.enrolledCount + 1 } : c
        ),
        messages: [newMsg, ...prev.messages],
      }));
      pushToast('success', 'Enrolled and queued for review');
      return { ok: true };
    },
    [locale, pushToast, state.campaigns, state.countrySettings, state.killSwitchActive, state.prospects, user?.name]
  );

  const activateScoringConfig = useCallback(
    (nextConfig: ScoringConfig) => {
      const errs = validateScoringConfig(nextConfig);
      if (errs.length > 0) {
        return { ok: false, errors: errs.map((e) => e.message) };
      }
      const stamp = nowJst();
      setState((prev) => {
        const maxVersion = prev.scoringConfigs
          .filter((c) => c.country === nextConfig.country)
          .reduce((max, c) => Math.max(max, c.version), 0);
        const activated: ScoringConfig = {
          ...nextConfig,
          version: maxVersion + 1,
          active: true,
          activatedAt: stamp,
        };
        return {
          ...prev,
          scoringConfigs: [
            activated,
            ...prev.scoringConfigs.map((c) =>
              c.country === nextConfig.country ? { ...c, active: false } : c
            ),
          ],
          prospects: prev.prospects.map((p) => {
            if (p.country !== nextConfig.country) return p;
            const rescored = rescoreProspect(p, activated);
            return { ...p, ...rescored };
          }),
        };
      });
      pushToast('success', 'New scoring config version activated & prospects rescored');
      return { ok: true };
    },
    [pushToast]
  );

  const createCampaign: LeadBotContextValue['createCampaign'] = useCallback(
    (input, activateNow) => {
      const created: Campaign = {
        ...input,
        id: `cmp-${Date.now().toString(36)}`,
        status: activateNow ? 'active' : 'draft',
        createdAt: new Date().toISOString().slice(0, 10),
        enrolledCount: 0,
      };
      setState((prev) => ({
        ...prev,
        campaigns: [created, ...prev.campaigns],
      }));
      pushToast('success', activateNow ? 'Campaign activated' : 'Campaign saved as draft');
      return created;
    },
    [pushToast]
  );

  const toggleCampaignStatus = useCallback(
    (campaignId: string) => {
      setState((prev) => ({
        ...prev,
        campaigns: prev.campaigns.map((c) =>
          c.id === campaignId
            ? { ...c, status: c.status === 'active' ? 'paused' : 'active' }
            : c
        ),
      }));
      pushToast('info', 'Campaign status updated');
    },
    [pushToast]
  );

  const approveMessage = useCallback(
    (messageId: string) => {
      const stamp = nowJst();
      setState((prev) => ({
        ...prev,
        messages: prev.messages.map((m) =>
          m.id === messageId
            ? {
                ...m,
                status: 'scheduled',
                approvalMode: 'human',
                approvedBy: user?.name ?? 'Editor',
                approvedAt: stamp,
                events: [
                  ...m.events,
                  {
                    id: `ev-ap-${Date.now().toString(36)}`,
                    type: 'approved',
                    at: stamp,
                    note: `Human approval by ${user?.name ?? 'Editor'}`,
                  },
                ],
              }
            : m
        ),
      }));
      pushToast('success', 'Message approved & scheduled');
    },
    [pushToast, user?.name]
  );

  const editMessageBody = useCallback(
    (messageId: string, subject: string, body: string) => {
      const stamp = nowJst();
      setState((prev) => ({
        ...prev,
        messages: prev.messages.map((m) =>
          m.id === messageId
            ? {
                ...m,
                subject,
                renderedBody: body,
                status: 'pending_review',
                approvalMode: 'pending',
                approvedBy: undefined,
                approvedAt: undefined,
                rawEml: buildRawEml({
                  fromName: 'MIRAI Lab Security & Engineering',
                  fromEmail: 'outreach@mirailab.jp',
                  toEmail: m.recipientEmail,
                  replyTo: 'kenji@mirailab.jp',
                  subject,
                  body,
                  optoutUrl: `https://mirailab.jp/u/tok-${m.prospectId}`,
                  messageId: m.id,
                  sentAt: stamp,
                }),
                events: [
                  ...m.events,
                  {
                    id: `ev-ed-${Date.now().toString(36)}`,
                    type: 'edited',
                    at: stamp,
                    note: 'Body edited; approval reset to pending_review',
                  },
                ],
              }
            : m
        ),
      }));
      pushToast('info', 'Body saved & approval reset to pending review');
    },
    [pushToast]
  );

  const rejectMessage = useCallback(
    (messageId: string, reason: string) => {
      const stamp = nowJst();
      setState((prev) => ({
        ...prev,
        messages: prev.messages.map((m) =>
          m.id === messageId
            ? {
                ...m,
                status: 'rejected',
                errorMessage: reason,
                events: [
                  ...m.events,
                  {
                    id: `ev-rj-${Date.now().toString(36)}`,
                    type: 'rejected',
                    at: stamp,
                    note: `Rejected: ${reason}`,
                  },
                ],
              }
            : m
        ),
      }));
      pushToast('info', 'Message rejected');
    },
    [pushToast]
  );

  const markMessagePosted = useCallback(
    (messageId: string) => {
      const stamp = nowJst();
      setState((prev) => ({
        ...prev,
        messages: prev.messages.map((m) =>
          m.id === messageId
            ? {
                ...m,
                status: 'sent',
                postedAt: stamp,
                sentAt: stamp,
                events: [
                  ...m.events,
                  {
                    id: `ev-post-${Date.now().toString(36)}`,
                    type: 'posted',
                    at: stamp,
                    note: `Postal letter marked posted by ${user?.name ?? 'Operator'}`,
                  },
                ],
              }
            : m
        ),
      }));
      pushToast('success', 'Letter marked as posted');
    },
    [pushToast, user?.name]
  );

  const runDryRunSend = useCallback(
    (messageId: string) => {
      const stamp = nowJst();
      setState((prev) => ({
        ...prev,
        messages: prev.messages.map((m) =>
          m.id === messageId
            ? {
                ...m,
                status: 'sent',
                approvalMode: m.approvalMode === 'pending' ? 'human' : m.approvalMode,
                approvedBy: m.approvedBy ?? user?.name ?? 'Admin',
                approvedAt: m.approvedAt ?? stamp,
                sentAt: stamp,
                events: [
                  ...m.events,
                  {
                    id: `ev-dry-${Date.now().toString(36)}`,
                    type: 'sent',
                    at: stamp,
                    note: 'Dry-run dispatch complete (.eml payload archived)',
                  },
                ],
              }
            : m
        ),
      }));
      pushToast('success', 'Dry-run send complete (.eml recorded)');
    },
    [pushToast, user?.name]
  );

  const addDncHash = useCallback(
    (
      country: CountryCode,
      kind: DncHashEntry['kind'],
      rawValue: string,
      reason: string,
      source: DncHashEntry['source'] = 'admin'
    ) => {
      const clean = rawValue.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
      if (!clean) return { ok: false, error: 'Value cannot be empty.' };
      if (state.dncHashes.some((d) => d.hashOrKey === clean)) {
        return { ok: false, error: 'Already exists in DNC hash index.' };
      }
      setState((prev) => ({
        ...prev,
        dncHashes: [
          {
            id: `dnch-${Date.now().toString(36)}`,
            country,
            kind,
            hashOrKey: clean,
            displayMask: kind === 'email_hash' ? `sha256:${clean.slice(0, 6)}...` : clean,
            reason: reason.trim() || 'Suppression entry',
            source,
            addedAt: new Date().toISOString().slice(0, 10),
          },
          ...prev.dncHashes,
        ],
        prospects: prev.prospects.map((p) =>
          p.domain === clean || p.corporateNumber === clean
            ? { ...p, dncState: 'suppressed', dncReason: reason || 'Matched DNC entry' }
            : p
        ),
      }));
      pushToast('success', 'DNC rule added');
      return { ok: true };
    },
    [pushToast, state.dncHashes]
  );

  const removeDncHash = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        dncHashes: prev.dncHashes.filter((d) => d.id !== id),
      }));
      pushToast('info', 'DNC rule removed');
    },
    [pushToast]
  );

  const submitPrivacyRequest: LeadBotContextValue['submitPrivacyRequest'] = useCallback(
    (input) => {
      const receivedAt = new Date().toISOString().slice(0, 10);
      const dueAt = addDaysIso(14);
      const masked = input.contactEmail.includes('@')
        ? `${input.contactEmail[0]}***@${input.contactEmail.split('@')[1]}`
        : '***';
      const created: PrivacyRequest = {
        id: `priv-${Date.now().toString(36)}`,
        country: input.country,
        requestType: input.requestType,
        organizationName: input.organizationName.trim(),
        contactEmailMasked: masked,
        corporateNumber: input.corporateNumber?.trim() || undefined,
        details: input.details.trim(),
        status: 'open',
        receivedAt,
        dueAt,
      };
      setState((prev) => ({
        ...prev,
        privacyRequests: [created, ...prev.privacyRequests],
      }));
      return created;
    },
    []
  );

  const updatePrivacyRequestStatus = useCallback(
    (id: string, status: PrivacyRequest['status']) => {
      setState((prev) => ({
        ...prev,
        privacyRequests: prev.privacyRequests.map((r) =>
          r.id === id
            ? {
                ...r,
                status,
                resolvedAt: status === 'completed' ? new Date().toISOString().slice(0, 10) : undefined,
              }
            : r
        ),
      }));
      pushToast('success', `Privacy request marked ${status}`);
    },
    [pushToast]
  );

  const processPublicUnsubscribe = useCallback((token: string) => {
    const rec = state.publicTokens.find((t) => t.token === token && t.kind === 'unsubscribe');
    if (!rec) return { ok: false };
    const stamp = nowJst();
    setState((prev) => ({
      ...prev,
      publicTokens: prev.publicTokens.map((t) =>
        t.token === token ? { ...t, used: true } : t
      ),
      prospects: prev.prospects.map((p) =>
        p.id === rec.prospectId
          ? {
              ...p,
              dncState: 'unsubscribed',
              dncReason: 'One-click unsubscribe',
              enrolledCampaignIds: [],
              timeline: [
                {
                  id: `tl-unsub-${Date.now().toString(36)}`,
                  kind: 'dnc',
                  actor: 'Public Unsubscribe (/u)',
                  occurredAt: stamp,
                  summary: { ja: '配信停止リクエストを受理', en: 'Unsubscribed via signed opt-out link' },
                },
                ...p.timeline,
              ],
            }
          : p
      ),
      messages: prev.messages.map((m) =>
        m.prospectId === rec.prospectId && (m.status === 'pending_review' || m.status === 'scheduled')
          ? {
              ...m,
              status: 'suppressed',
              errorMessage: 'Suppressed after one-click unsubscribe',
            }
          : m
      ),
    }));
    return { ok: true, businessName: rec.businessName };
  }, [state.publicTokens]);

  const processPublicOptIn = useCallback((token: string) => {
    const rec = state.publicTokens.find((t) => t.token === token && t.kind === 'optin');
    if (!rec) return { ok: false };
    const stamp = nowJst();
    setState((prev) => ({
      ...prev,
      publicTokens: prev.publicTokens.map((t) =>
        t.token === token ? { ...t, used: true } : t
      ),
      prospects: prev.prospects.map((p) =>
        p.id === rec.prospectId
          ? {
              ...p,
              dncState: 'clear',
              timeline: [
                {
                  id: `tl-optin-${Date.now().toString(36)}`,
                  kind: 'dnc',
                  actor: 'Public Opt-In (/optin)',
                  occurredAt: stamp,
                  summary: { ja: 'オプトイン同意を確認・記録', en: 'Explicit opt-in consent recorded' },
                },
                ...p.timeline,
              ],
            }
          : p
      ),
    }));
    return { ok: true, businessName: rec.businessName };
  }, [state.publicTokens]);

  const resetLeadBotData = useCallback(() => {
    setState(createInitialLeadBotState());
    pushToast('info', 'Lead Bot state reset');
  }, [pushToast]);

  return (
    <LeadBotContext.Provider
      value={{
        hydrated,
        state,
        setCountry,
        toggleKillSwitch,
        approveLegalReview,
        saveSenderIdentity,
        saveRetention,
        approveSourceTerms,
        toggleSourceEnabled,
        triggerSourceRun,
        toggleRunPaused,
        importCsvProspects,
        confirmProspect,
        rejectProspect,
        snoozeProspect,
        verifyWebsiteManual,
        mergeProspect,
        editProspectField,
        addManualContact,
        enrollProspectInCampaign,
        activateScoringConfig,
        createCampaign,
        toggleCampaignStatus,
        approveMessage,
        editMessageBody,
        rejectMessage,
        markMessagePosted,
        runDryRunSend,
        addDncHash,
        removeDncHash,
        submitPrivacyRequest,
        updatePrivacyRequestStatus,
        processPublicUnsubscribe,
        processPublicOptIn,
        resetLeadBotData,
      }}
    >
      {children}
    </LeadBotContext.Provider>
  );
}

export function useLeadBotStore() {
  const ctx = useContext(LeadBotContext);
  if (!ctx) {
    throw new Error('useLeadBotStore must be used inside LeadBotStoreProvider');
  }
  return ctx;
}
