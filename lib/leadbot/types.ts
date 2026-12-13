export type CountryCode = 'JP' | 'DE' | 'US';

export type ProspectTier = 'A' | 'B' | 'C' | 'D' | 'X';
export type ProspectLane = 'normal' | 'verify';
export type ProspectStatus = 'discovered' | 'in_review' | 'confirmed' | 'rejected' | 'snoozed' | 'merged';
export type WebsiteStatus = 'verified' | 'unverified' | 'unreachable' | 'no_site';
export type DecayClass = 'fresh' | 'aging' | 'stale' | 'evergreen';
export type EvidenceKind = 'website_check' | 'source_record' | 'signal' | 'operator' | 'consent';
export type MessageChannel = 'email' | 'letter';
export type MessageStatus = 'pending_review' | 'approved' | 'scheduled' | 'sent' | 'suppressed' | 'failed' | 'rejected';

export interface BilingualText {
  ja: string;
  en: string;
}

export interface ScoreRuleHit {
  id: string;
  ruleKey: string;
  dimension: 'fit' | 'signal' | 'reachability' | 'timing';
  label: BilingualText;
  points: number;
  decayClass: DecayClass;
  decayMultiplier: number;
  observedAt: string;
  evidenceId?: string;
}

export interface UnknownVerifyItem {
  id: string;
  field: string;
  label: BilingualText;
  potentialPoints: number;
  howToVerify: BilingualText;
  resolved: boolean;
}

export interface EvidenceRecord {
  id: string;
  kind: EvidenceKind;
  title: BilingualText;
  excerpt: string;
  sourceUrl?: string;
  observedAt: string;
  licence: string;
}

export interface ProvenanceField {
  field: string;
  label: BilingualText;
  value: string;
  sourceName: string;
  fetchedAt: string;
  licence: string;
  termsVersion: string;
  locked: boolean;
}

export interface WebsiteFinding {
  id: string;
  category: 'tls' | 'headers' | 'cms' | 'performance' | 'dns';
  severity: 'info' | 'warning' | 'critical';
  title: BilingualText;
  detail: BilingualText;
  evidenceUrl?: string;
  checkedAt: string;
}

export interface ProspectContact {
  id: string;
  email: string;
  roleTitle: string;
  salutation: string;
  evidenceExcerpt: string;
  evidenceUrl: string;
  consentBasis: 'published_business_address' | 'opt_in' | 'operator_verified';
  addedBy: 'bot' | 'operator';
  verifiedAt: string;
  dncBlocked: boolean;
}

export interface TimelineEvent {
  id: string;
  kind: 'discovered' | 'scored' | 'website_check' | 'review' | 'enrolled' | 'send' | 'dnc';
  actor: string;
  occurredAt: string;
  summary: BilingualText;
}

export interface Prospect {
  id: string;
  country: CountryCode;
  businessName: string;
  corporateNumber: string;
  domain: string;
  websiteUrl: string;
  segment: string;
  region: string;
  status: ProspectStatus;
  lane: ProspectLane;
  tier: ProspectTier;
  provisional: boolean;
  score: number;
  sortKey: number;
  confidence: number;
  websiteStatus: WebsiteStatus;
  snoozeUntil?: string;
  rejectReason?: string;
  mergedIntoId?: string;
  crmLeadId?: string;
  sourceName: string;
  discoveredAt: string;
  observationSentence: BilingualText;
  lockedFields: string[];
  dncState: 'clear' | 'suppressed' | 'unsubscribed';
  dncReason?: string;
  dimensions: {
    fit: number;
    signal: number;
    reachability: number;
    timing: number;
  };
  ruleHits: ScoreRuleHit[];
  unknowns: UnknownVerifyItem[];
  evidences: EvidenceRecord[];
  provenance: ProvenanceField[];
  websiteFindings: WebsiteFinding[];
  contacts: ProspectContact[];
  timeline: TimelineEvent[];
  enrolledCampaignIds: string[];
}

export interface LeadBotSource {
  id: string;
  country: CountryCode;
  name: string;
  kind: 'registry' | 'opendata' | 'csv_import' | 'directory';
  enabled: boolean;
  circuitState: 'closed' | 'half_open' | 'open';
  termsApproved: boolean;
  termsVersion: string;
  termsAgeDays: number;
  termsChanged: boolean;
  termsSummary: BilingualText;
  licence: string;
  lastRunAt: string | null;
  sevenDaySuccessRate: number;
  newCount: number;
  updatedCount: number;
  freshnessDays: number;
  quotaUsed: number;
  quotaLimit: number;
  errorClassCounts: Record<string, number>;
  coverageProbe: {
    region: string;
    estimatedTotal: number;
    capturedCount: number;
    lastProbedAt: string;
  }[];
}

export interface SourceRun {
  id: string;
  country: CountryCode;
  sourceId: string;
  sourceName: string;
  region: string;
  segment: string;
  status: 'queued' | 'running' | 'paused' | 'completed' | 'failed';
  circuitState: 'closed' | 'half_open' | 'open';
  createdCount: number;
  updatedCount: number;
  errorCount: number;
  errorSummary?: string;
  startedAt: string;
  finishedAt?: string;
}

export interface ScoringRuleWeight {
  ruleKey: string;
  dimension: 'fit' | 'signal' | 'reachability' | 'timing';
  label: BilingualText;
  points: number;
  enabled: boolean;
}

export interface ScoringConfig {
  version: number;
  country: CountryCode;
  active: boolean;
  activatedAt: string | null;
  dimensionCaps: {
    fit: number;
    signal: number;
    reachability: number;
    timing: number;
  };
  tierThresholds: {
    A: number;
    B: number;
    C: number;
    D: number;
  };
  minConfidenceForAB: number;
  freshnessDecayDays: {
    agingStart: number;
    staleStart: number;
    agingMultiplier: number;
    staleMultiplier: number;
  };
  allowedRegions: string[];
  allowedSegments: string[];
  queueVerifyBoost: number;
  rules: ScoringRuleWeight[];
}

export interface SenderIdentity {
  country: CountryCode;
  fromName: string;
  fromEmail: string;
  replyToEmail: string;
  physicalAddress: string;
  spfVerified: boolean;
  dkimVerified: boolean;
  dmarcPolicy: 'none' | 'quarantine' | 'reject';
  complete: boolean;
}

export interface CountrySettingsState {
  country: CountryCode;
  legalReviewApproved: boolean;
  legalReviewDate: string | null;
  legalReviewNote: string;
  emailBlocked: boolean;
  retentionDaysProspect: number;
  retentionDaysSendLog: number;
  retentionDaysSuppression: number;
  senderIdentity: SenderIdentity;
}

export interface CampaignStep {
  id: string;
  stepOrder: number;
  delayDays: number;
  channel: MessageChannel;
  subject: string;
  body: string;
  approved: boolean;
}

export interface Campaign {
  id: string;
  country: CountryCode;
  name: string;
  status: 'draft' | 'active' | 'paused';
  automationEnabled: boolean;
  senderEmail: string;
  filters: {
    minTier: ProspectTier;
    segments: string[];
    regions: string[];
    requireVerifiedWebsite: boolean;
  };
  sendWindowStart: string;
  sendWindowEnd: string;
  dailyCap: number;
  trackOpens: boolean;
  trackClicks: boolean;
  steps: CampaignStep[];
  createdAt: string;
  enrolledCount: number;
}

export interface OutboundMessage {
  id: string;
  country: CountryCode;
  campaignId: string;
  campaignName: string;
  prospectId: string;
  prospectName: string;
  recipientEmail: string;
  channel: MessageChannel;
  status: MessageStatus;
  approvalMode: 'pending' | 'human' | 'auto';
  approvedBy?: string;
  approvedAt?: string;
  scheduledFor: string;
  sentAt?: string;
  postedAt?: string;
  subject: string;
  renderedBody: string;
  rawEml: string;
  headersJson: Record<string, string>;
  gateDecisionJson: {
    allowed: boolean;
    checks: { name: string; passed: boolean; detail: string }[];
  };
  consentRecord: {
    basis: string;
    sourceUrl: string;
    verifiedAt: string;
  };
  events: {
    id: string;
    type: 'queued' | 'approved' | 'edited' | 'rejected' | 'sent' | 'posted' | 'delivered' | 'bounced' | 'unsubscribed';
    at: string;
    note: string;
  }[];
  errorMessage?: string;
}

export interface DncHashEntry {
  id: string;
  country: CountryCode;
  kind: 'domain' | 'email_hash' | 'corporate_number' | 'phone';
  hashOrKey: string;
  displayMask: string;
  reason: string;
  source: 'admin' | 'unsubscribe_link' | 'bot_optout' | 'privacy_request';
  addedAt: string;
}

export interface PrivacyRequest {
  id: string;
  country: CountryCode;
  requestType: 'access' | 'erasure' | 'rectification' | 'objection';
  organizationName: string;
  contactEmailMasked: string;
  corporateNumber?: string;
  details: string;
  status: 'open' | 'in_progress' | 'completed';
  receivedAt: string;
  dueAt: string;
  resolvedAt?: string;
}

export interface PublicTokenRecord {
  token: string;
  kind: 'unsubscribe' | 'redirect' | 'optin';
  prospectId: string;
  campaignId?: string;
  maskedEmail: string;
  businessName: string;
  targetUrl?: string;
  used: boolean;
}

export interface LeadBotWorkspaceState {
  activeCountry: CountryCode;
  killSwitchActive: boolean;
  killSwitchReason: string;
  countrySettings: Record<CountryCode, CountrySettingsState>;
  sources: LeadBotSource[];
  runs: SourceRun[];
  prospects: Prospect[];
  scoringConfigs: ScoringConfig[];
  campaigns: Campaign[];
  messages: OutboundMessage[];
  dncHashes: DncHashEntry[];
  privacyRequests: PrivacyRequest[];
  publicTokens: PublicTokenRecord[];
}
