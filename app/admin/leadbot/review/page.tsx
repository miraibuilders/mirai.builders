'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CalendarClock,
  Check,
  Edit3,
  ExternalLink,
  GitMerge,
  Globe,
  HelpCircle,
  Keyboard,
  X,
} from 'lucide-react';
import {
  Badge,
  Banner,
  Button,
  FormField,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
} from '@/components/admin/ui';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import { useLocale } from '@/components/providers/LocaleProvider';
import { canEditLeadBot, useLeadBotStore } from '@/components/leadbot/LeadBotStoreProvider';
import {
  ConfidenceChip,
  EmptyState,
  EvidenceLink,
  LaneIndicator,
  LockedFieldPill,
  ReasonChip,
  StatusBadge,
  TierBadge,
} from '@/components/leadbot/kit';
import { LEADBOT_COPY } from '@/lib/leadbot/i18n';
import type { Prospect, ProspectTier } from '@/lib/leadbot/types';

const TIER_ORDER: Record<ProspectTier, number> = { A: 5, B: 4, C: 3, D: 2, X: 1 };
const PAGE_SIZE = 3;

export default function ReviewQueuePage() {
  const { locale } = useLocale();
  const { user } = useAdminStore();
  const {
    state,
    confirmProspect,
    rejectProspect,
    snoozeProspect,
    verifyWebsiteManual,
    mergeProspect,
    editProspectField,
  } = useLeadBotStore();

  const editable = canEditLeadBot(user?.role);

  // QueueFilters
  const [tierFilter, setTierFilter] = useState<string>('');
  const [segmentFilter, setSegmentFilter] = useState<string>('');
  const [regionFilter, setRegionFilter] = useState<string>('');
  const [minConfidence, setMinConfidence] = useState<string>('0');
  const [cursorIndex, setCursorIndex] = useState<number>(0);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  // Action Modals
  const [rejectTarget, setRejectTarget] = useState<Prospect | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [snoozeTarget, setSnoozeTarget] = useState<Prospect | null>(null);
  const [snoozeDate, setSnoozeDate] = useState('2026-12-20');
  const [verifyTarget, setVerifyTarget] = useState<Prospect | null>(null);
  const [verifyUrl, setVerifyUrl] = useState('');
  const [verifyNote, setVerifyNote] = useState('');
  const [mergeTarget, setMergeTarget] = useState<Prospect | null>(null);
  const [mergeDestinationId, setMergeDestinationId] = useState('');
  const [editTarget, setEditTarget] = useState<Prospect | null>(null);
  const [editUrlValue, setEditUrlValue] = useState('');

  const sortedQueue = useMemo(() => {
    const minC = Number(minConfidence) || 0;
    return state.prospects
      .filter((p) => {
        if (p.country !== state.activeCountry) return false;
        if (p.status !== 'in_review' && p.status !== 'discovered') return false;
        if (tierFilter && p.tier !== tierFilter) return false;
        if (segmentFilter && p.segment !== segmentFilter) return false;
        if (regionFilter && p.region !== regionFilter) return false;
        if (p.confidence < minC) return false;
        return true;
      })
      .sort((a, b) => {
        // lane (verify first) -> tier -> sort_key desc
        if (a.lane !== b.lane) return a.lane === 'verify' ? -1 : 1;
        if (a.tier !== b.tier) return TIER_ORDER[b.tier] - TIER_ORDER[a.tier];
        return b.sortKey - a.sortKey;
      });
  }, [
    state.prospects,
    state.activeCountry,
    tierFilter,
    segmentFilter,
    regionFilter,
    minConfidence,
  ]);

  const safeCursor = cursorIndex >= sortedQueue.length ? 0 : cursorIndex;
  const pageCards = sortedQueue.slice(safeCursor, safeCursor + PAGE_SIZE);
  const activeProspect =
    pageCards.find((p) => p.id === selectedCardId) ?? pageCards[0] ?? null;

  // Keyboard shortcut: press C to Confirm active card (ignoring inputs/textareas/selects)
  useEffect(() => {
    if (!editable || !activeProspect) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        confirmProspect(activeProspect.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeProspect, confirmProspect, editable]);

  const countrySegments = useMemo(
    () => Array.from(new Set(state.prospects.filter((p) => p.country === state.activeCountry).map((p) => p.segment))),
    [state.prospects, state.activeCountry]
  );
  const countryRegions = useMemo(
    () => Array.from(new Set(state.prospects.filter((p) => p.country === state.activeCountry).map((p) => p.region))),
    [state.prospects, state.activeCountry]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${locale === 'ja' ? LEADBOT_COPY.reviewTitle.ja : LEADBOT_COPY.reviewTitle.en} (${sortedQueue.length})`}
        description={locale === 'ja' ? LEADBOT_COPY.reviewDesc.ja : LEADBOT_COPY.reviewDesc.en}
        actions={
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9D8F5] bg-white px-3 py-1.5 text-xs text-[#4C5E7D]">
            <Keyboard className="w-3.5 h-3.5 text-[#2A6BFF]" aria-hidden="true" />
            <span>Press <kbd className="font-mono-code font-bold text-[#0A1530]">C</kbd> to Confirm active card</span>
          </div>
        }
      />

      {!editable && (
        <Banner tone="info">
          {locale === 'ja' ? LEADBOT_COPY.readOnlyWarning.ja : LEADBOT_COPY.readOnlyWarning.en}
        </Banner>
      )}

      {/* QueueFilters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 rounded-2xl border border-[#D4E0F5] bg-white p-4">
        <FormField label="Tier" htmlFor="qf-tier">
          <Select
            id="qf-tier"
            value={tierFilter}
            onChange={(e) => {
              setTierFilter(e.target.value);
              setCursorIndex(0);
            }}
          >
            <option value="">All tiers</option>
            {(['A', 'B', 'C', 'D', 'X'] as const).map((t) => (
              <option key={t} value={t}>
                Tier {t}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Segment" htmlFor="qf-segment">
          <Select
            id="qf-segment"
            value={segmentFilter}
            onChange={(e) => {
              setSegmentFilter(e.target.value);
              setCursorIndex(0);
            }}
          >
            <option value="">All segments</option>
            {countrySegments.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Region" htmlFor="qf-region">
          <Select
            id="qf-region"
            value={regionFilter}
            onChange={(e) => {
              setRegionFilter(e.target.value);
              setCursorIndex(0);
            }}
          >
            <option value="">All regions</option>
            {countryRegions.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField label="Min confidence" htmlFor="qf-conf">
          <Select
            id="qf-conf"
            value={minConfidence}
            onChange={(e) => {
              setMinConfidence(e.target.value);
              setCursorIndex(0);
            }}
          >
            <option value="0">Any confidence</option>
            <option value="0.6">60%+</option>
            <option value="0.75">75%+</option>
            <option value="0.85">85%+</option>
          </Select>
        </FormField>

        <div className="flex items-end">
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => {
              setTierFilter('');
              setSegmentFilter('');
              setRegionFilter('');
              setMinConfidence('0');
              setCursorIndex(0);
            }}
          >
            Reset filters
          </Button>
        </div>
      </div>

      {/* Review Cards */}
      {sortedQueue.length === 0 ? (
        <EmptyState
          title={locale === 'ja' ? 'レビュー待ちはありません' : 'Review queue is clear'}
          description={
            locale === 'ja'
              ? '探索キューから新しい法人を取り込むか、フィルターを解除してください。'
              : 'Trigger a discovery run or clear filters to inspect more prospects.'
          }
        />
      ) : (
        <div className="space-y-4">
          {pageCards.map((prospect) => {
            const isActive = activeProspect?.id === prospect.id;
            const top3Reasons = prospect.ruleHits.slice(0, 3);
            const openUnknowns = prospect.unknowns.filter((u) => !u.resolved);

            return (
              <article
                key={prospect.id}
                data-testid={`review-card-${prospect.id}`}
                onClick={() => setSelectedCardId(prospect.id)}
                className={`rounded-2xl border bg-white p-5 transition-all space-y-4 ${
                  isActive
                    ? 'border-[#2A6BFF] ring-2 ring-[#2A6BFF]/15 shadow-sm'
                    : 'border-[#D4E0F5] hover:border-[#8FB2F0]'
                }`}
              >
                {/* Header row */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <TierBadge tier={prospect.tier} provisional={prospect.provisional} />
                      <LaneIndicator lane={prospect.lane} />
                      <ConfidenceChip value={prospect.confidence} />
                      {prospect.dncState !== 'clear' && (
                        <Badge tone="danger">DNC: {prospect.dncState}</Badge>
                      )}
                      {prospect.lockedFields.length > 0 && <LockedFieldPill />}
                    </div>
                    <h2 className="text-base sm:text-lg font-semibold text-[#0A1530] flex flex-wrap items-center gap-2">
                      <Link
                        href={`/leadbot/prospects/${prospect.id}`}
                        className="hover:text-[#1F55D6] transition-colors"
                      >
                        {prospect.businessName}
                      </Link>
                      <span className="font-mono-code text-xs font-normal text-[#5B6B86]">
                        #{prospect.corporateNumber}
                      </span>
                    </h2>
                    <p className="text-xs text-[#5B6B86]">
                      {prospect.region} · {prospect.segment} · Score{' '}
                      <strong className="text-[#0A1530]">{prospect.score}</strong> (sortKey {prospect.sortKey})
                    </p>
                  </div>

                  {/* Website status + deep link */}
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <StatusBadge status={prospect.websiteStatus} label={`Web: ${prospect.websiteStatus}`} />
                    {prospect.websiteUrl ? (
                      <Link
                        href={`/leadbot/prospects/${prospect.id}?tab=website`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1F55D6] hover:underline"
                      >
                        <Globe className="w-3 h-3" aria-hidden="true" />
                        <span>{prospect.domain || prospect.websiteUrl}</span>
                        <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span className="text-xs text-amber-700 font-medium">No verified URL yet</span>
                    )}
                  </div>
                </div>

                {/* Top 3 Reasons + Evidence links */}
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B6B86]">
                    {locale === 'ja' ? '上位スコアリング根拠 & エビデンス' : 'Top 3 scoring reasons & evidence'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {top3Reasons.map((hit) => {
                      const ev = prospect.evidences.find((e) => e.id === hit.evidenceId);
                      return (
                        <div key={hit.id} className="inline-flex items-center gap-1.5">
                          <ReasonChip
                            label={hit.label}
                            points={hit.points}
                            decayClass={hit.decayClass}
                          />
                          {ev && (
                            <EvidenceLink
                              kind={ev.kind}
                              label={locale === 'ja' ? ev.title.ja : ev.title.en}
                              href={ev.sourceUrl}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Unknowns -> How to verify */}
                {openUnknowns.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-1.5">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                      <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {locale === 'ja' ? '未確認項目（確認手順）' : 'How to verify unknowns'}
                      </span>
                    </p>
                    <ul className="space-y-1 text-xs text-amber-900">
                      {openUnknowns.map((u) => (
                        <li key={u.id}>
                          <strong>{locale === 'ja' ? u.label.ja : u.label.en}</strong> (+{u.potentialPoints}pt):{' '}
                          {locale === 'ja' ? u.howToVerify.ja : u.howToVerify.en}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* DecisionActions */}
                <div className="pt-3 border-t border-[#EEF3FB] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={!editable}
                      onClick={(e) => {
                        e.stopPropagation();
                        confirmProspect(prospect.id);
                      }}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Confirm (C)</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!editable}
                      onClick={(e) => {
                        e.stopPropagation();
                        setVerifyTarget(prospect);
                        setVerifyUrl(prospect.websiteUrl || 'https://');
                        setVerifyNote('');
                      }}
                    >
                      <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Verify website</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!editable}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSnoozeTarget(prospect);
                      }}
                    >
                      <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Snooze</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!editable}
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditTarget(prospect);
                        setEditUrlValue(prospect.websiteUrl);
                      }}
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit & lock</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!editable}
                      onClick={(e) => {
                        e.stopPropagation();
                        setMergeTarget(prospect);
                        const firstOther = state.prospects.find((p) => p.id !== prospect.id);
                        setMergeDestinationId(firstOther?.id ?? '');
                      }}
                    >
                      <GitMerge className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Merge</span>
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={!editable}
                      onClick={(e) => {
                        e.stopPropagation();
                        setRejectTarget(prospect);
                        setRejectReason('');
                      }}
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reject</span>
                    </Button>
                  </div>

                  <Link
                    href={`/leadbot/prospects/${prospect.id}`}
                    className="text-xs font-semibold text-[#1F55D6] hover:underline"
                  >
                    Open full detail →
                  </Link>
                </div>
              </article>
            );
          })}

          {/* Keyset Pagination Bar */}
          <div className="flex items-center justify-between pt-2 text-xs text-[#5B6B86]">
            <span>
              Showing {safeCursor + 1}–{Math.min(safeCursor + PAGE_SIZE, sortedQueue.length)} of{' '}
              {sortedQueue.length}
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={safeCursor === 0}
                onClick={() => setCursorIndex(Math.max(0, safeCursor - PAGE_SIZE))}
              >
                Previous keyset
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={safeCursor + PAGE_SIZE >= sortedQueue.length}
                onClick={() => setCursorIndex(safeCursor + PAGE_SIZE)}
              >
                Next keyset
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal (reason required) */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={rejectTarget ? `Reject ${rejectTarget.businessName}` : ''}
        description="A rejection reason is required for audit logs."
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={!rejectReason.trim()}
              onClick={() => {
                if (rejectTarget && rejectReason.trim()) {
                  rejectProspect(rejectTarget.id, rejectReason.trim());
                  setRejectTarget(null);
                }
              }}
            >
              Confirm rejection
            </Button>
          </>
        }
      >
        <FormField label="Rejection reason" htmlFor="rej-reason" required>
          <Textarea
            id="rej-reason"
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. Out of target employee range / subsidiary duplicate"
          />
        </FormField>
      </Modal>

      {/* Snooze Modal */}
      <Modal
        open={Boolean(snoozeTarget)}
        onClose={() => setSnoozeTarget(null)}
        title={snoozeTarget ? `Snooze ${snoozeTarget.businessName}` : ''}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSnoozeTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (snoozeTarget) {
                  snoozeProspect(snoozeTarget.id, snoozeDate);
                  setSnoozeTarget(null);
                }
              }}
            >
              Snooze
            </Button>
          </>
        }
      >
        <FormField label="Re-surface on date" htmlFor="snz-date" required>
          <Input
            id="snz-date"
            type="date"
            value={snoozeDate}
            onChange={(e) => setSnoozeDate(e.target.value)}
          />
        </FormField>
      </Modal>

      {/* Verify Website Modal */}
      <Modal
        open={Boolean(verifyTarget)}
        onClose={() => setVerifyTarget(null)}
        title={verifyTarget ? `Verify website — ${verifyTarget.businessName}` : ''}
        description="Recording a verified corporate website updates website_status and lifts provisional A? hold."
        footer={
          <>
            <Button variant="secondary" onClick={() => setVerifyTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!verifyUrl.startsWith('http')}
              onClick={() => {
                if (verifyTarget) {
                  verifyWebsiteManual(verifyTarget.id, verifyUrl, verifyNote);
                  setVerifyTarget(null);
                }
              }}
            >
              Save verification
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Official corporate URL" htmlFor="vw-url" required>
            <Input
              id="vw-url"
              value={verifyUrl}
              onChange={(e) => setVerifyUrl(e.target.value)}
              placeholder="https://example.co.jp"
            />
          </FormField>
          <FormField label="Verification note" htmlFor="vw-note" optional>
            <Input
              id="vw-note"
              value={verifyNote}
              onChange={(e) => setVerifyNote(e.target.value)}
              placeholder="Matched corporate number on /company page"
            />
          </FormField>
        </div>
      </Modal>

      {/* Merge Duplicates Modal */}
      <Modal
        open={Boolean(mergeTarget)}
        onClose={() => setMergeTarget(null)}
        title={mergeTarget ? `Merge ${mergeTarget.businessName}` : ''}
        description="Archive this duplicate record and consolidate into destination prospect."
        footer={
          <>
            <Button variant="secondary" onClick={() => setMergeTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!mergeDestinationId}
              onClick={() => {
                if (mergeTarget && mergeDestinationId) {
                  mergeProspect(mergeTarget.id, mergeDestinationId);
                  setMergeTarget(null);
                }
              }}
            >
              Merge record
            </Button>
          </>
        }
      >
        <FormField label="Destination prospect" htmlFor="mrg-dest" required>
          <Select
            id="mrg-dest"
            value={mergeDestinationId}
            onChange={(e) => setMergeDestinationId(e.target.value)}
          >
            {state.prospects
              .filter((p) => p.id !== mergeTarget?.id)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.businessName} ({p.tier} · {p.score})
                </option>
              ))}
          </Select>
        </FormField>
      </Modal>

      {/* Edit & Lock Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={editTarget ? `Edit & lock URL — ${editTarget.businessName}` : ''}
        description="Locked fields are protected from automated crawler overwrites."
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (editTarget) {
                  editProspectField(editTarget.id, 'websiteUrl', editUrlValue);
                  setEditTarget(null);
                }
              }}
            >
              Save & lock field
            </Button>
          </>
        }
      >
        <FormField label="Website URL" htmlFor="edit-lock-url" required>
          <Input
            id="edit-lock-url"
            value={editUrlValue}
            onChange={(e) => setEditUrlValue(e.target.value)}
          />
        </FormField>
      </Modal>
    </div>
  );
}
