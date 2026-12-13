'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Plus,
  Rocket,
  Save,
  Sparkles,
  Trash2,
  XCircle,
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
  Textarea,
} from '@/components/admin/ui';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import { useLocale } from '@/components/providers/LocaleProvider';
import {
  canEditLeadBot,
  isAdminLeadBot,
  useLeadBotStore,
} from '@/components/leadbot/LeadBotStoreProvider';
import {
  evaluateCampaignAudience,
  isSenderIdentityComplete,
  lintCampaignTemplate,
  renderEmailTemplate,
} from '@/lib/leadbot/scoring';
import type {
  Campaign,
  CampaignStep,
  MessageChannel,
  Prospect,
  ProspectTier,
} from '@/lib/leadbot/types';

export const MERGE_TOKENS = [
  '{{business.name}}',
  '{{business.domain}}',
  '{{business.region}}',
  '{{contact.salutation}}',
  '{{observation.sentence}}',
  '{{sender.name}}',
  '{{sender.email}}',
  '{{sender.address}}',
  '{{optout_url}}',
] as const;

export function TokenPicker({ onInsert }: { onInsert: (token: string) => void }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B6B86]">
        Insert merge token
      </p>
      <div className="flex flex-wrap gap-1.5">
        {MERGE_TOKENS.map((tok) => (
          <button
            key={tok}
            type="button"
            onClick={() => onInsert(tok)}
            className="rounded-md border border-[#C9D8F5] bg-[#F7FAFF] hover:border-[#2A6BFF] hover:bg-[#EAF1FC] px-2 py-1 font-mono-code text-[11px] text-[#0A1530] cursor-pointer transition-colors"
          >
            {tok}
          </button>
        ))}
      </div>
    </div>
  );
}

export function LivePreview({
  subject,
  body,
  sampleProspects,
  country,
}: {
  subject: string;
  body: string;
  sampleProspects: Prospect[];
  country: Campaign['country'];
}) {
  const { locale } = useLocale();
  const { state } = useLeadBotStore();
  const [previewLang, setPreviewLang] = useState<'ja' | 'en'>(locale);
  const sender = state.countrySettings[country].senderIdentity;
  const samples = sampleProspects.slice(0, 3);

  return (
    <div className="rounded-2xl border border-[#D4E0F5] bg-[#F8FAFE] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1530]">
          <Eye className="w-3.5 h-3.5 text-[#2A6BFF]" aria-hidden="true" />
          <span>Live preview ({samples.length} sample prospects)</span>
        </span>
        <div className="inline-flex rounded-lg border border-[#C9D8F5] bg-white p-0.5">
          {(['ja', 'en'] as const).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setPreviewLang(lang)}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase cursor-pointer ${
                previewLang === lang ? 'bg-[#0A1530] text-white' : 'text-[#5B6B86]'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>
      </div>

      {samples.length === 0 ? (
        <p className="text-xs text-[#5B6B86]">No sample prospects in {country}.</p>
      ) : (
        <div className="space-y-3">
          {samples.map((p) => (
            <div
              key={p.id}
              className="rounded-xl border border-[#DCE6F8] bg-white p-3.5 space-y-1.5 text-xs"
            >
              <div className="flex items-center justify-between text-[11px] text-[#5B6B86]">
                <strong className="text-[#0A1530]">{p.businessName}</strong>
                <span>{p.contacts[0]?.email ?? '(no email)'}</span>
              </div>
              <p className="font-semibold text-[#1F55D6]">
                Subject: {renderEmailTemplate(subject, p, sender, previewLang)}
              </p>
              <pre className="whitespace-pre-wrap font-sans text-xs text-[#2B3D5E] leading-relaxed bg-[#F7FAFF] rounded-lg p-2.5 border border-[#EEF3FB]">
                {renderEmailTemplate(body, p, sender, previewLang)}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const DEFAULT_BODY = [
  '{{contact.salutation}}',
  '',
  '公開Webサイトの基本診断にて確認できた点をご案内いたします。',
  '{{observation.sentence}}',
  '',
  '配信停止をご希望の場合は下記URLよりワンクリックで停止できます。',
  '{{optout_url}}',
  '',
  '-- ',
  '{{sender.name}}',
  '{{sender.address}}',
].join('\n');

export function CampaignWizard({ initialCampaign }: { initialCampaign?: Campaign }) {
  const router = useRouter();
  const { user } = useAdminStore();
  const { state, createCampaign } = useLeadBotStore();

  const editable = canEditLeadBot(user?.role);
  const admin = isAdminLeadBot(user?.role);

  const [stepIndex, setStepIndex] = useState(0);
  const [name, setName] = useState(initialCampaign?.name ?? 'Q4 パッシブ診断アウトリーチ');
  const [country, setCountry] = useState<Campaign['country']>(
    initialCampaign?.country ?? state.activeCountry
  );
  const [minTier, setMinTier] = useState<ProspectTier>(initialCampaign?.filters.minTier ?? 'B');
  const [selectedSegments, setSelectedSegments] = useState<string[]>(
    initialCampaign?.filters.segments ?? ['manufacturing', 'professional_office']
  );
  const [requireVerifiedWebsite, setRequireVerifiedWebsite] = useState<boolean>(
    initialCampaign?.filters.requireVerifiedWebsite ?? true
  );
  const [steps, setSteps] = useState<CampaignStep[]>(
    initialCampaign?.steps ?? [
      {
        id: 'st-1',
        stepOrder: 1,
        delayDays: 0,
        channel: 'email',
        subject: '【セキュリティ所見】{{business.name}} 公開サイト確認',
        body: DEFAULT_BODY,
        approved: true,
      },
    ]
  );
  const [activeStepEdit, setActiveStepEdit] = useState(0);
  const [sendWindowStart, setSendWindowStart] = useState(
    initialCampaign?.sendWindowStart ?? '09:30'
  );
  const [sendWindowEnd, setSendWindowEnd] = useState(
    initialCampaign?.sendWindowEnd ?? '17:00'
  );
  const [dailyCap, setDailyCap] = useState(initialCampaign?.dailyCap ?? 25);
  const [trackOpens, setTrackOpens] = useState(initialCampaign?.trackOpens ?? false);
  const [trackClicks, setTrackClicks] = useState(initialCampaign?.trackClicks ?? false);

  // Automation safety confirmation
  const [automationEnabled, setAutomationEnabled] = useState(
    initialCampaign?.automationEnabled ?? false
  );
  const [typedConfirmName, setTypedConfirmName] = useState('');
  const [ackChecked, setAckChecked] = useState(false);

  const countrySettings = state.countrySettings[country];
  const senderComplete = isSenderIdentityComplete(countrySettings.senderIdentity);

  const preflightBlockers = useMemo(() => {
    const blockers: { label: string; passed: boolean; detail: string }[] = [
      {
        label: 'Country legal review approved',
        passed: countrySettings.legalReviewApproved,
        detail: countrySettings.legalReviewApproved
          ? `Approved ${countrySettings.legalReviewDate ?? ''}`
          : 'Blocked until legal review sign-off',
      },
      {
        label: 'Sender identity & DKIM complete',
        passed: senderComplete,
        detail: senderComplete
          ? countrySettings.senderIdentity.fromEmail
          : 'Missing sender address or SPF/DKIM/DMARC verification',
      },
      {
        label: 'At least 1 campaign step configured',
        passed: steps.length > 0,
        detail: `${steps.length} step(s)`,
      },
      {
        label: 'All step templates pass lint & opt-out footer checks',
        passed: steps.every((s) => s.approved && lintCampaignTemplate(s.subject, s.body).ok),
        detail: steps.every((s) => s.approved && lintCampaignTemplate(s.subject, s.body).ok)
          ? 'Approved & opt-out footer present'
          : 'Unapproved step or missing {{optout_url}}',
      },
    ];
    return blockers;
  }, [countrySettings, senderComplete, steps]);

  const audienceStats = useMemo(
    () =>
      evaluateCampaignAudience(
        state.prospects,
        {
          minTier,
          segments: selectedSegments,
          regions: [],
          requireVerifiedWebsite,
        },
        country
      ),
    [state.prospects, minTier, selectedSegments, requireVerifiedWebsite, country]
  );

  const currentStep = steps[activeStepEdit] ?? steps[0];
  const currentLint = currentStep
    ? lintCampaignTemplate(currentStep.subject, currentStep.body)
    : { ok: false, errors: ['Add a step'], warnings: [] };

  const sampleProspects = useMemo(() => {
    const list = state.prospects.filter((p) => p.country === country);
    return list.length > 0 ? list : state.prospects;
  }, [country, state.prospects]);

  const allPreflightPassed = preflightBlockers.every((b) => b.passed);
  const automationSafe =
    !automationEnabled ||
    (admin && typedConfirmName.trim() === name.trim() && ackChecked);

  const STEP_TITLES = [
    '1. Country & Pre-flight',
    '2. Audience Filter',
    '3. Steps & Templates',
    '4. Rules & Automation',
    '5. Review & Activate',
  ];

  const handleFinish = (activateNow: boolean) => {
    createCampaign(
      {
        country,
        name: name.trim(),
        automationEnabled: activateNow ? automationEnabled : false,
        senderEmail: countrySettings.senderIdentity.fromEmail || 'outreach@mirailab.jp',
        filters: {
          minTier,
          segments: selectedSegments,
          regions: [],
          requireVerifiedWebsite,
        },
        sendWindowStart,
        sendWindowEnd,
        dailyCap,
        trackOpens,
        trackClicks,
        steps,
      },
      activateNow
    );
    router.push('/leadbot/campaigns');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={initialCampaign ? `Campaign: ${initialCampaign.name}` : 'New campaign wizard'}
        description="5-step compliance-gated sequence builder with live token rendering and opt-out verification."
      />

      {!editable && (
        <Banner tone="info">Viewer role cannot create or modify campaigns.</Banner>
      )}

      {/* Stepper Nav */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {STEP_TITLES.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStepIndex(idx)}
            className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
              stepIndex === idx
                ? 'border-[#2A6BFF] bg-[#0A1530] text-white'
                : 'border-[#D4E0F5] bg-white text-[#4C5E7D] hover:bg-[#F5F8FD]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Step 1: StepCountrySenderPreflight */}
      {stepIndex === 0 && (
        <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-5">
          <SectionHeader title="Step 1 · Country, Sender & Pre-flight Blockers" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Campaign name" htmlFor="cw-name" required>
              <Input
                id="cw-name"
                value={name}
                disabled={!editable}
                onChange={(e) => setName(e.target.value)}
              />
            </FormField>
            <FormField label="Target country" htmlFor="cw-country" required>
              <Select
                id="cw-country"
                value={country}
                disabled={!editable}
                onChange={(e) => setCountry(e.target.value as Campaign['country'])}
              >
                <option value="JP">JP — Japan</option>
                <option value="DE">DE — Germany</option>
                <option value="US">US — United States</option>
              </Select>
            </FormField>
          </div>

          <div className="rounded-xl border border-[#DCE6F8] bg-[#F8FAFE] p-4 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4C5E7D]">
              Pre-flight safety checks
            </p>
            <ul className="space-y-2 text-xs">
              {preflightBlockers.map((b) => (
                <li key={b.label} className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 font-medium text-[#0A1530]">
                    {b.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
                    )}
                    <span>{b.label}</span>
                  </span>
                  <Badge tone={b.passed ? 'success' : 'danger'}>{b.detail}</Badge>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Step 2: StepAudienceFilter */}
      {stepIndex === 1 && (
        <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-5">
          <SectionHeader
            title="Step 2 · Audience Filter & Exclusions"
            description="Live match simulation including automatic suppression rules."
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField label="Minimum Tier" htmlFor="cw-tier">
              <Select
                id="cw-tier"
                value={minTier}
                disabled={!editable}
                onChange={(e) => setMinTier(e.target.value as ProspectTier)}
              >
                <option value="A">Tier A only</option>
                <option value="B">Tier A & B</option>
                <option value="C">Tier A, B & C</option>
              </Select>
            </FormField>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#1B2B4B]">Segments</span>
              <div className="flex flex-wrap gap-1.5">
                {['manufacturing', 'professional_office', 'logistics', 'healthcare', 'saas_b2b'].map(
                  (seg) => {
                    const checked = selectedSegments.includes(seg);
                    return (
                      <button
                        key={seg}
                        type="button"
                        disabled={!editable}
                        onClick={() =>
                          setSelectedSegments((prev) =>
                            checked ? prev.filter((s) => s !== seg) : [...prev, seg]
                          )
                        }
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                          checked
                            ? 'border-[#2A6BFF] bg-[#2A6BFF]/10 text-[#1F55D6]'
                            : 'border-[#D4E0F5] bg-white text-[#5B6B86]'
                        }`}
                      >
                        {seg}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            <div className="flex items-end">
              <label className="inline-flex items-center gap-2 rounded-lg border border-[#C9D8F5] px-3 py-2 text-xs font-medium text-[#0A1530] cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireVerifiedWebsite}
                  disabled={!editable}
                  onChange={(e) => setRequireVerifiedWebsite(e.target.checked)}
                />
                <span>Require verified website</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="rounded-xl border border-[#2A6BFF]/40 bg-[#F4F8FF] p-3.5">
              <p className="text-[11px] font-semibold uppercase text-[#1F55D6]">Eligible</p>
              <p className="font-display text-2xl font-semibold text-[#0A1530]">
                {audienceStats.eligible.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5EEFB] p-3.5">
              <p className="text-[11px] font-semibold uppercase text-[#5B6B86]">Excl: DNC/Unsub</p>
              <p className="font-display text-2xl font-semibold text-rose-700">
                {audienceStats.excluded.dncOrUnsubscribed}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5EEFB] p-3.5">
              <p className="text-[11px] font-semibold uppercase text-[#5B6B86]">Excl: Tier/Contact</p>
              <p className="font-display text-2xl font-semibold text-[#0A1530]">
                {audienceStats.excluded.belowTier}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5EEFB] p-3.5">
              <p className="text-[11px] font-semibold uppercase text-[#5B6B86]">Excl: Unverified</p>
              <p className="font-display text-2xl font-semibold text-[#0A1530]">
                {audienceStats.excluded.unverifiedWebsite}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5EEFB] p-3.5">
              <p className="text-[11px] font-semibold uppercase text-[#5B6B86]">Excl: Scope</p>
              <p className="font-display text-2xl font-semibold text-[#0A1530]">
                {audienceStats.excluded.regionOrSegment}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Step 3: StepStepsTemplates + TokenPicker + LivePreview */}
      {stepIndex === 2 && currentStep && (
        <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-5">
          <SectionHeader
            title="Step 3 · Sequence Steps, Templates & Live Preview"
            actions={
              editable && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const nextOrder = steps.length + 1;
                    setSteps((prev) => [
                      ...prev,
                      {
                        id: `st-${Date.now().toString(36)}`,
                        stepOrder: nextOrder,
                        delayDays: nextOrder * 3,
                        channel: 'email',
                        subject: 'Follow-up: {{business.name}}',
                        body: DEFAULT_BODY,
                        approved: false,
                      },
                    ]);
                    setActiveStepEdit(steps.length);
                  }}
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add step</span>
                </Button>
              )
            }
          />

          <div className="flex flex-wrap gap-2">
            {steps.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setActiveStepEdit(idx)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  activeStepEdit === idx
                    ? 'border-[#2A6BFF] bg-[#2A6BFF] text-white'
                    : 'border-[#D4E0F5] bg-white text-[#0A1530]'
                }`}
              >
                <span>
                  Step {st.stepOrder} · {st.channel} (Day +{st.delayDays})
                </span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Channel" htmlFor="st-channel">
                  <Select
                    id="st-channel"
                    value={currentStep.channel}
                    disabled={!editable}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((s, idx) =>
                          idx === activeStepEdit
                            ? { ...s, channel: e.target.value as MessageChannel }
                            : s
                        )
                      )
                    }
                  >
                    <option value="email">email</option>
                    <option value="letter">letter</option>
                  </Select>
                </FormField>
                <FormField label="Delay (days)" htmlFor="st-delay">
                  <Input
                    id="st-delay"
                    type="number"
                    min={0}
                    value={currentStep.delayDays}
                    disabled={!editable}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((s, idx) =>
                          idx === activeStepEdit ? { ...s, delayDays: Number(e.target.value) || 0 } : s
                        )
                      )
                    }
                  />
                </FormField>
              </div>

              <FormField label="Subject" htmlFor="st-subject" required>
                <Input
                  id="st-subject"
                  value={currentStep.subject}
                  disabled={!editable}
                  onChange={(e) =>
                    setSteps((prev) =>
                      prev.map((s, idx) =>
                        idx === activeStepEdit ? { ...s, subject: e.target.value } : s
                      )
                    )
                  }
                />
              </FormField>

              <TokenPicker
                onInsert={(tok) =>
                  setSteps((prev) =>
                    prev.map((s, idx) =>
                      idx === activeStepEdit ? { ...s, body: `${s.body}\n${tok}` } : s
                    )
                  )
                }
              />

              <FormField label="Body template" htmlFor="st-body" required>
                <Textarea
                  id="st-body"
                  rows={8}
                  value={currentStep.body}
                  disabled={!editable}
                  onChange={(e) =>
                    setSteps((prev) =>
                      prev.map((s, idx) =>
                        idx === activeStepEdit ? { ...s, body: e.target.value } : s
                      )
                    )
                  }
                  className="font-mono-code text-xs"
                />
              </FormField>

              {/* Template lint status */}
              {!currentLint.ok ? (
                <Banner tone="danger" title="Template lint errors">
                  <ul className="list-disc pl-4 text-xs">
                    {currentLint.errors.map((er) => (
                      <li key={er}>{er}</li>
                    ))}
                  </ul>
                </Banner>
              ) : (
                <Banner tone="success" title="Compliance & opt-out footer verified">
                  Includes valid opt-out link token and clean merge syntax.
                </Banner>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0A1530] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={currentStep.approved}
                    disabled={!editable}
                    onChange={(e) =>
                      setSteps((prev) =>
                        prev.map((s, idx) =>
                          idx === activeStepEdit ? { ...s, approved: e.target.checked } : s
                        )
                      )
                    }
                  />
                  <span>Approve step template for outreach</span>
                </label>

                {editable && steps.length > 1 && (
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      setSteps((prev) => prev.filter((_, idx) => idx !== activeStepEdit));
                      setActiveStepEdit(0);
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove step</span>
                  </Button>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <LivePreview
                subject={currentStep.subject}
                body={currentStep.body}
                sampleProspects={sampleProspects}
                country={country}
              />
            </div>
          </div>
        </section>
      )}

      {/* Step 4: StepRules */}
      {stepIndex === 3 && (
        <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-5">
          <SectionHeader title="Step 4 · Delivery Windows, Caps & Automation Toggle" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Window start (local)" htmlFor="cw-start">
              <Input
                id="cw-start"
                type="time"
                value={sendWindowStart}
                disabled={!editable}
                onChange={(e) => setSendWindowStart(e.target.value)}
              />
            </FormField>
            <FormField label="Window end (local)" htmlFor="cw-end">
              <Input
                id="cw-end"
                type="time"
                value={sendWindowEnd}
                disabled={!editable}
                onChange={(e) => setSendWindowEnd(e.target.value)}
              />
            </FormField>
            <FormField label="Daily send cap" htmlFor="cw-cap">
              <Input
                id="cw-cap"
                type="number"
                min={1}
                max={200}
                value={dailyCap}
                disabled={!editable}
                onChange={(e) => setDailyCap(Number(e.target.value) || 1)}
              />
            </FormField>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={trackOpens}
                disabled={!editable}
                onChange={(e) => setTrackOpens(e.target.checked)}
              />
              <span>Track opens (respect country privacy rules)</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={trackClicks}
                disabled={!editable}
                onChange={(e) => setTrackClicks(e.target.checked)}
              />
              <span>Wrap CTA links via signed /r/[token]</span>
            </label>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-amber-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={automationEnabled}
                  disabled={!admin}
                  onChange={(e) => setAutomationEnabled(e.target.checked)}
                />
                <span>Enable unattended automated sending (Admin only)</span>
              </label>
              <Badge tone={automationEnabled ? 'warning' : 'neutral'}>
                {automationEnabled ? 'Automated mode' : 'Human review required'}
              </Badge>
            </div>

            {!admin && (
              <p className="text-xs text-amber-900">
                Only Admin accounts can unlock automated sequence execution.
              </p>
            )}

            {automationEnabled && (
              <div className="space-y-3 pt-2 border-t border-amber-200">
                <FormField
                  label={`Type exact campaign name ("${name}") to confirm automated execution`}
                  htmlFor="cw-confirm-name"
                  required
                >
                  <Input
                    id="cw-confirm-name"
                    value={typedConfirmName}
                    onChange={(e) => setTypedConfirmName(e.target.value)}
                    placeholder={name}
                  />
                </FormField>
                <label className="inline-flex items-center gap-2 text-xs text-amber-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ackChecked}
                    onChange={(e) => setAckChecked(e.target.checked)}
                  />
                  <span>
                    I confirm DNC checks, legal review sign-off, and unsubscribe headers are verified.
                  </span>
                </label>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Step 5: StepReviewActivate */}
      {stepIndex === 4 && (
        <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-5">
          <SectionHeader title="Step 5 · Review Checklist & Activation" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl border border-[#E5EEFB] p-4 space-y-1.5">
              <p className="font-semibold text-[#0A1530]">Configuration Summary</p>
              <p>Campaign: {name}</p>
              <p>Country: {country}</p>
              <p>Eligible prospects: {audienceStats.eligible.length}</p>
              <p>Steps: {steps.length} · Window {sendWindowStart}–{sendWindowEnd} (cap {dailyCap}/day)</p>
              <p>Approval mode: {automationEnabled ? 'Auto (admin confirmed)' : 'Human approval'}</p>
            </div>

            <div className="rounded-xl border border-[#E5EEFB] p-4 space-y-2">
              <p className="font-semibold text-[#0A1530]">Gate Status</p>
              {allPreflightPassed ? (
                <p className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>All pre-flight blockers clear</span>
                </p>
              ) : (
                <p className="inline-flex items-center gap-1.5 text-rose-700 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pre-flight blockers unresolved (Step 1 / Step 3)</span>
                </p>
              )}
              {!automationSafe && (
                <p className="text-rose-700">
                  Type exact campaign name and check acknowledgement in Step 4 to activate automation.
                </p>
              )}
            </div>
          </div>

          {editable && (
            <div className="flex flex-wrap justify-end gap-2.5 pt-2 border-t border-[#E9F0FA]">
              <Button variant="secondary" onClick={() => handleFinish(false)}>
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save as draft</span>
              </Button>
              <Button
                variant="primary"
                disabled={!admin || !allPreflightPassed || !automationSafe}
                onClick={() => handleFinish(true)}
              >
                <Rocket className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{admin ? 'Activate campaign' : 'Admin required to activate'}</span>
              </Button>
            </div>
          )}
        </section>
      )}

      {/* Wizard Footer Nav */}
      <div className="flex items-center justify-between pt-1">
        <Button
          variant="secondary"
          disabled={stepIndex === 0}
          onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
        >
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back</span>
        </Button>
        <Button
          variant="primary"
          disabled={stepIndex === 4}
          onClick={() => setStepIndex((i) => Math.min(4, i + 1))}
        >
          <span>Next step</span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
