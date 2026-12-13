import {
  pgTable,
  uuid,
  text,
  timestamp,
  jsonb,
  boolean,
  integer,
  serial,
  index,
  check,
  char,
  numeric,
  real,
  date,
  pgEnum,
  uniqueIndex,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// Enums
export const countryCodeEnum = pgEnum('country_code', ['JP', 'DE', 'US', 'XK']);
export const prospectStatusEnum = pgEnum('prospect_status', ['discovered','enriching','needs_review','confirmed','rejected','snoozed','merged','suppressed','archived']);
export const sourceStatusEnum = pgEnum('source_status', ['needs_review','enabled','paused','excluded']);
export const sourceCategoryEnum = pgEnum('source_category', ['registry','directory','mapping','web','import']);
export const sourceModeEnum = pgEnum('source_mode', ['api','bulk_file','manual_import','crawl']);
export const runStatusEnum = pgEnum('run_status', ['running','succeeded','partial','failed','aborted']);
export const httpPurposeEnum = pgEnum('http_purpose', ['registry_api','site_check','contact_extract','terms_snapshot','search_api','robots']);
export const messageStatusEnum = pgEnum('message_status', ['draft','pending_review','approved','scheduled','sending','sent','bounced','failed','cancelled','suppressed','rejected']);
export const approvalModeEnum = pgEnum('approval_mode', ['human','automation']);
export const consentBasisEnum = pgEnum('consent_basis', ['opt_in_explicit','business_card','existing_relationship','published_business_address','legitimate_interest_b2b']);
export const dncReasonEnum = pgEnum('dnc_reason', ['unsubscribed','complaint','hard_bounce','requested_deletion','no_solicitation_notice','operator_added','legal_hold','existing_customer','competitor','replied_not_interested']);
export const dncSourceEnum = pgEnum('dnc_source', ['unsubscribe_link','reply_classifier','bounce_processor','feedback_loop','website_notice','manual','import']);
export const enrollmentStatusEnum = pgEnum('enrollment_status', ['pending_review','active','paused','completed','stopped']);
export const gateStageEnum = pgEnum('gate_stage', ['enroll','draft','approve','schedule','pre_send','import']);
export const actorTypeEnum = pgEnum('actor_type', ['user','system','worker']);
export const privacyKindEnum = pgEnum('privacy_kind', ['disclosure','correction','cease_use','deletion','opt_out']);
export const privacyStatusEnum = pgEnum('privacy_status', ['open','done','rejected']);
export const privacyReceivedViaEnum = pgEnum('privacy_received_via', ['email','web','letter','phone']);
export const contactKindEnum = pgEnum('contact_kind', ['email','phone','form_url','postal']);
export const contactStatusEnum = pgEnum('contact_status', ['active','suppressed','invalid','erased']);
export const contactVerificationEnum = pgEnum('contact_verification', ['unverified','syntax_ok','mx_ok','bounced','replied']);
export const websiteCheckStatusEnum = pgEnum('website_check_status', ['ok','dns_fail','tcp_fail','tls_fail','http_error','robots_blocked','timeout','parked']);
export const signalStatusEnum = pgEnum('signal_status', ['active','stale','resolved']);
export const serviceLineEnum = pgEnum('service_line', ['website_build','website_redesign','health_check','legacy_migration','internal_systems','retainer']);
export const evidenceClassEnum = pgEnum('evidence_class', ['web_check','registry','map','hiring','operator']);
export const entityKindEnum = pgEnum('entity_kind', ['corporation','foreign_company_branch','association','sole_proprietor','unknown']);
export const websiteStatusEnum = pgEnum('website_status', ['has_site','no_site','social_only','dead','parked','unknown']);
export const siteKindEnum = pgEnum('site_kind', ['own_domain','builder_subdomain','blog_platform']);
export const scoringConfigStatusEnum = pgEnum('scoring_config_status', ['draft','active','archived']);
export const scoreTierEnum = pgEnum('score_tier', ['A','B','C','D','X']);
export const senderTransportEnum = pgEnum('sender_transport', ['dry_run','smtp','ses']);
export const senderStatusEnum = pgEnum('sender_status', ['draft','active','suspended']);
export const templateStatusEnum = pgEnum('template_status', ['draft','approved','archived']);
export const sequenceStatusEnum = pgEnum('sequence_status', ['draft','active','paused','archived']);
export const autoSendScopeEnum = pgEnum('auto_send_scope', ['followups_only','all_steps']);
export const messageChannelEnum = pgEnum('message_channel', ['email','letter']);
export const messageEventTypeEnum = pgEnum('message_event_type', ['queued','sent','deferred','bounce_soft','bounce_hard','complaint','open','click','reply','unsubscribe']);

// lb_country_profiles
export const lbCountryProfiles = pgTable('lb_country_profiles', {
  countryCode: char('country_code', { length: 2 }).primaryKey(),
  name: text('name').notNull(),
  enabled: boolean('enabled').notNull().default(false),
  defaultLocale: text('default_locale').notNull(),
  timezone: text('timezone').notNull(),
  profile: jsonb('profile').notNull(),
  profileVersion: integer('profile_version').notNull().default(1),
  legalReview: jsonb('legal_review').notNull().default(sql`'{}'`),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// lb_sources
export const lbSources = pgTable('lb_sources', {
  id: text('id').primaryKey(),
  countryCode: char('country_code', { length: 2 }).notNull().references(() => lbCountryProfiles.countryCode),
  category: sourceCategoryEnum('category').notNull(),
  name: text('name').notNull(),
  adapterKey: text('adapter_key').notNull(),
  mode: sourceModeEnum('mode').notNull(),
  status: sourceStatusEnum('status').notNull().default('needs_review'),
  priority: integer('priority').notNull().default(50),
  licence: text('licence'),
  licenceUrl: text('licence_url'),
  attributionText: text('attribution_text'),
  termsUrl: text('terms_url'),
  rateLimitRps: numeric('rate_limit_rps', { precision: 6, scale: 3 }),
  dailyQuota: integer('daily_quota'),
  monthlyBudgetJpy: integer('monthly_budget_jpy').notNull().default(0),
  evaluation: jsonb('evaluation').notNull().default(sql`'{}'`),
  circuitState: text('circuit_state').notNull().default('closed'),
  circuitOpenedAt: timestamp('circuit_opened_at', { withTimezone: true }),
  consecutiveFailures: integer('consecutive_failures').notNull().default(0),
  enabledBy: text('enabled_by'),
  enabledAt: timestamp('enabled_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  statusEnabledCheck: check('status_enabled_check', sql`(status <> 'enabled' OR (enabled_by IS NOT NULL AND enabled_at IS NOT NULL))`),
}));

// lb_source_terms_snapshots
export const lbSourceTermsSnapshots = pgTable('lb_source_terms_snapshots', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  sourceId: text('source_id').notNull().references(() => lbSources.id),
  fetchedAt: timestamp('fetched_at', { withTimezone: true }).notNull(),
  url: text('url').notNull(),
  contentHash: text('content_hash').notNull(),
  contentText: text('content_text').notNull(),
  httpStatus: integer('http_status'),
  decision: text('decision'),
  reviewedBy: text('reviewed_by'),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  notes: text('notes'),
}, (table) => ({
  sourceHashUnique: uniqueIndex('source_terms_source_hash_unique').on(table.sourceId, table.contentHash),
}));

// lb_source_runs
export const lbSourceRuns = pgTable('lb_source_runs', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  sourceId: text('source_id').notNull().references(() => lbSources.id),
  countryCode: char('country_code', { length: 2 }).notNull(),
  kind: text('kind').notNull(),
  status: runStatusEnum('status').notNull().default('running'),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
  releaseLabel: text('release_label'),
  params: jsonb('params').notNull().default(sql`'{}'`),
  cursor: jsonb('cursor'),
  seen: integer('seen').notNull().default(0),
  created: integer('created').notNull().default(0),
  updated: integer('updated').notNull().default(0),
  rejected: integer('rejected').notNull().default(0),
  errors: integer('errors').notNull().default(0),
  errorSummary: text('error_summary'),
});

// lb_http_log
export const lbHttpLog = pgTable('lb_http_log', {
  id: serial('id').primaryKey(),
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
  host: text('host').notNull(),
  url: text('url').notNull(),
  method: text('method').notNull().default('GET'),
  purpose: httpPurposeEnum('purpose').notNull(),
  sourceId: text('source_id'),
  prospectId: uuid('prospect_id'),
  status: integer('status'),
  robotsAllowed: boolean('robots_allowed'),
  userAgent: text('user_agent'),
  durationMs: integer('duration_ms'),
  bytes: integer('bytes'),
  error: text('error'),
}, (table) => ({
  hostIdx: index('http_log_host_idx').on(table.host, table.at),
  sourceIdx: index('http_log_source_idx').on(table.sourceId, table.at),
}));

// lb_host_policies
export const lbHostPolicies = pgTable('lb_host_policies', {
  host: text('host').primaryKey(),
  robotsTxt: text('robots_txt'),
  robotsFetchedAt: timestamp('robots_fetched_at', { withTimezone: true }),
  robotsExpiresAt: timestamp('robots_expires_at', { withTimezone: true }),
  disallowAll: boolean('disallow_all').notNull().default(false),
  crawlDelayMs: integer('crawl_delay_ms').notNull().default(5000),
  nextAllowedAt: timestamp('next_allowed_at', { withTimezone: true }).notNull().defaultNow(),
  failureStreak: integer('failure_streak').notNull().default(0),
  blockedUntil: timestamp('blocked_until', { withTimezone: true }),
});

// lb_prospects
export const lbProspects = pgTable('lb_prospects', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  countryCode: char('country_code', { length: 2 }).notNull().references(() => lbCountryProfiles.countryCode),
  status: prospectStatusEnum('status').notNull().default('discovered'),
  corpIdScheme: text('corp_id_scheme'),
  corpId: text('corp_id'),
  entityKind: entityKindEnum('entity_kind').notNull().default('unknown'),
  name: text('name').notNull(),
  nameCore: text('name_core').notNull(),
  legalForm: text('legal_form'),
  nameKana: text('name_kana'),
  nameEn: text('name_en'),
  segment: text('segment'),
  segmentMatchedBy: text('segment_matched_by'),
  tags: text('tags').array().notNull().default(sql`'{}'`),
  industryScheme: text('industry_scheme'),
  industryCode: text('industry_code'),
  industryLabel: text('industry_label'),
  employeeCount: integer('employee_count'),
  employeeBasis: text('employee_basis'),
  capitalAmount: integer('capital_amount'),
  registeredOn: date('registered_on'),
  foundedOn: date('founded_on'),
  postalCode: text('postal_code'),
  regionCode: text('region_code'),
  city: text('city'),
  addressLine: text('address_line'),
  addressNorm: text('address_norm'),
  lat: real('lat'),
  lng: real('lng'),
  geohash5: text('geohash5'),
  phoneE164: text('phone_e164'),
  websiteStatus: websiteStatusEnum('website_status').notNull().default('unknown'),
  websiteBasis: jsonb('website_basis').notNull().default(sql`'{}'`),
  siteKind: siteKindEnum('site_kind'),
  primaryDomain: text('primary_domain'),
  socialLinks: jsonb('social_links').notNull().default(sql`'[]'`),
  operatingStatus: text('operating_status').notNull().default('unknown'),
  dedupKey: text('dedup_key').notNull(),
  mergedInto: uuid('merged_into'),
  leadId: uuid('lead_id'),
  scoreTotal: numeric('score_total', { precision: 5, scale: 2 }),
  scoreTier: scoreTierEnum('score_tier'),
  scoreConfidence: numeric('score_confidence', { precision: 3, scale: 2 }),
  scorePotential: numeric('score_potential', { precision: 5, scale: 2 }),
  scoreStale: boolean('score_stale').notNull().default(true),
  firstSeenAt: timestamp('first_seen_at', { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
  lastEnrichedAt: timestamp('last_enriched_at', { withTimezone: true }),
}, (table) => ({
  corpUq: uniqueIndex('prospects_corp_uq').on(table.countryCode, table.corpIdScheme, table.corpId),
  statusIdx: index('prospects_status_idx').on(table.countryCode, table.status, table.scoreTier),
  regionIdx: index('prospects_region_idx').on(table.countryCode, table.regionCode, table.segment),
  dedupIdx: index('prospects_dedup_idx').on(table.dedupKey),
  domainIdx: index('prospects_primary_domain_idx').on(table.primaryDomain),
  phoneIdx: index('prospects_phone_idx').on(table.phoneE164),
  geohashIdx: index('prospects_geohash_idx').on(table.geohash5),
  nameTrgmIdx: index('prospects_name_trgm').using('gin', table.nameCore),
}));

// lb_prospect_source_records
export const lbProspectSourceRecords = pgTable('lb_prospect_source_records', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  prospectId: uuid('prospect_id').references(() => lbProspects.id),
  sourceId: text('source_id').notNull().references(() => lbSources.id),
  sourceRecordId: text('source_record_id').notNull(),
  sourceUrl: text('source_url'),
  runId: uuid('run_id').references(() => lbSourceRuns.id),
  fetchedAt: timestamp('fetched_at', { withTimezone: true }).notNull(),
  licence: text('licence').notNull(),
  attribution: text('attribution'),
  termsSnapshotId: uuid('terms_snapshot_id').references(() => lbSourceTermsSnapshots.id),
  payloadHash: text('payload_hash').notNull(),
  normalized: jsonb('normalized').notNull(),
  raw: jsonb('raw'),
  matchMethod: text('match_method'),
  matchConfidence: numeric('match_confidence', { precision: 3, scale: 2 }),
  isCurrent: boolean('is_current').notNull().default(true),
}, (table) => ({
  sourceRecordUnique: uniqueIndex('source_records_unique').on(table.sourceId, table.sourceRecordId, table.payloadHash),
  prospectIdx: index('source_records_prospect_idx').on(table.prospectId),
  sourceIdx: index('source_records_source_idx').on(table.sourceId, table.sourceRecordId),
}));

// lb_prospect_field_provenance
export const lbProspectFieldProvenance = pgTable('lb_prospect_field_provenance', {
  prospectId: uuid('prospect_id').notNull().references(() => lbProspects.id),
  field: text('field').notNull(),
  value: jsonb('value'),
  sourceRecordId: uuid('source_record_id').references(() => lbProspectSourceRecords.id),
  confidence: numeric('confidence', { precision: 3, scale: 2 }).notNull(),
  observedAt: timestamp('observed_at', { withTimezone: true }).notNull(),
  locked: boolean('locked').notNull().default(false),
  candidates: jsonb('candidates').notNull().default(sql`'[]'`),
}, (table) => ({
  pk: sql`PRIMARY KEY (${table.prospectId}, ${table.field})`,
}));

// lb_prospect_domains
export const lbProspectDomains = pgTable('lb_prospect_domains', {
  prospectId: uuid('prospect_id').notNull().references(() => lbProspects.id),
  domain: text('domain').notNull(),
  url: text('url'),
  foundVia: text('found_via').notNull(),
  verification: text('verification').notNull().default('unverified'),
  evidence: jsonb('evidence').notNull().default(sql`'[]'`),
  siteKind: siteKindEnum('site_kind'),
  isPrimary: boolean('is_primary').notNull().default(false),
  httpStatus: integer('http_status'),
  lastCheckedAt: timestamp('last_checked_at', { withTimezone: true }),
}, (table) => ({
  domainUnique: uniqueIndex('prospect_domains_unique').on(table.prospectId, table.domain),
  domainIdx: index('prospect_domains_domain_idx').on(table.domain),
}));

// lb_prospect_contacts
export const lbProspectContacts = pgTable('lb_prospect_contacts', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  prospectId: uuid('prospect_id').notNull().references(() => lbProspects.id),
  kind: contactKindEnum('kind').notNull(),
  value: text('value').notNull(),
  valueNorm: text('value_norm').notNull(),
  roleBased: boolean('role_based'),
  personalNameLike: boolean('personal_name_like').notNull().default(false),
  foundVia: text('found_via').notNull(),
  foundOnUrl: text('found_on_url'),
  publishedForBusiness: boolean('published_for_business').notNull().default(false),
  noSolicitationNotice: boolean('no_solicitation_notice').notNull().default(false),
  noticeExcerpt: text('notice_excerpt'),
  evidence: jsonb('evidence').notNull().default(sql`'{}'`),
  verification: contactVerificationEnum('verification').notNull().default('unverified'),
  status: contactStatusEnum('status').notNull().default('active'),
  firstSeenAt: timestamp('first_seen_at', { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp('last_seen_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  contactUnique: uniqueIndex('contacts_unique').on(table.prospectId, table.kind, table.valueNorm),
  kindNormIdx: index('contacts_kind_norm_idx').on(table.kind, table.valueNorm),
}));

// lb_merge_candidates
export const lbMergeCandidates = pgTable('lb_merge_candidates', {
  aId: uuid('a_id').notNull().references(() => lbProspects.id),
  bId: uuid('b_id').notNull().references(() => lbProspects.id),
  similarity: numeric('similarity', { precision: 3, scale: 2 }).notNull(),
  reasons: jsonb('reasons').notNull(),
  status: text('status').notNull().default('pending'),
  decidedBy: text('decided_by'),
  decidedAt: timestamp('decided_at', { withTimezone: true }),
}, (table) => ({
  abCheck: check('merge_ab_check', sql`a_id < b_id`),
  abUnique: uniqueIndex('merge_candidates_unique').on(table.aId, table.bId),
}));

// lb_website_checks
export const lbWebsiteChecks = pgTable('lb_website_checks', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  prospectId: uuid('prospect_id').notNull().references(() => lbProspects.id),
  domain: text('domain').notNull(),
  scannerVersion: text('scanner_version').notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
  status: websiteCheckStatusEnum('status').notNull(),
  finalUrl: text('final_url'),
  httpStatus: integer('http_status'),
  redirectChain: jsonb('redirect_chain'),
  tls: jsonb('tls'),
  securityHeaders: jsonb('security_headers'),
  dns: jsonb('dns'),
  tech: jsonb('tech'),
  httpsOk: boolean('https_ok'),
  hasViewportMeta: boolean('has_viewport_meta'),
  copyrightYearMax: integer('copyright_year_max'),
  generator: text('generator'),
  pagesFetched: integer('pages_fetched').notNull().default(0),
  summary: jsonb('summary').notNull().default(sql`'{}'`),
}, (table) => ({
  checkIdx: index('website_checks_idx').on(table.prospectId, table.startedAt),
}));

// lb_website_findings
export const lbWebsiteFindings = pgTable('lb_website_findings', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  checkId: uuid('check_id').notNull().references(() => lbWebsiteChecks.id),
  prospectId: uuid('prospect_id').notNull().references(() => lbProspects.id),
  code: text('code').notNull(),
  severity: text('severity').notNull(),
  category: text('category').notNull(),
  evidence: jsonb('evidence').notNull(),
  observedAt: timestamp('observed_at', { withTimezone: true }).notNull(),
}, (table) => ({
  findingsIdx: index('website_findings_idx').on(table.prospectId, table.code),
}));

// lb_signals
export const lbSignals = pgTable('lb_signals', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  prospectId: uuid('prospect_id').notNull().references(() => lbProspects.id),
  code: text('code').notNull(),
  serviceLine: serviceLineEnum('service_line').notNull(),
  evidenceClass: evidenceClassEnum('evidence_class').notNull(),
  strength: numeric('strength', { precision: 3, scale: 2 }).notNull().default('1'),
  status: signalStatusEnum('status').notNull().default('active'),
  evidence: jsonb('evidence').notNull(),
  observedAt: timestamp('observed_at', { withTimezone: true }).notNull(),
  detectorVersion: integer('detector_version').notNull(),
}, (table) => ({
  signalUnique: uniqueIndex('signals_unique').on(table.prospectId, table.code),
}));

// lb_scoring_configs
export const lbScoringConfigs = pgTable('lb_scoring_configs', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  countryCode: char('country_code', { length: 2 }).references(() => lbCountryProfiles.countryCode),
  name: text('name').notNull(),
  version: integer('version').notNull(),
  status: scoringConfigStatusEnum('status').notNull().default('draft'),
  config: jsonb('config').notNull(),
  changeNote: text('change_note'),
  createdBy: text('created_by'),
  activatedBy: text('activated_by'),
  activatedAt: timestamp('activated_at', { withTimezone: true }),
}, (table) => ({
  versionUnique: uniqueIndex('scoring_configs_version_unique').on(sql`coalesce(${table.countryCode}, '**')`, table.version),
  activeUnique: uniqueIndex('scoring_configs_active_unique').on(sql`coalesce(${table.countryCode}, '**')`),
}));

// lb_prospect_scores
export const lbProspectScores = pgTable('lb_prospect_scores', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  prospectId: uuid('prospect_id').notNull().references(() => lbProspects.id),
  configId: uuid('config_id').notNull().references(() => lbScoringConfigs.id),
  computedAt: timestamp('computed_at', { withTimezone: true }).notNull().defaultNow(),
  total: numeric('total', { precision: 5, scale: 2 }),
  tier: scoreTierEnum('tier').notNull(),
  confidence: numeric('confidence', { precision: 3, scale: 2 }).notNull(),
  potential: numeric('potential', { precision: 5, scale: 2 }),
  breakdown: jsonb('breakdown').notNull(),
  inputsHash: text('inputs_hash').notNull(),
  isCurrent: boolean('is_current').notNull().default(true),
}, (table) => ({
  currentUnique: uniqueIndex('prospect_scores_current_unique')
    .on(table.prospectId)
    .where(sql`is_current`),
}));

// lb_review_decisions
export const lbReviewDecisions = pgTable('lb_review_decisions', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  prospectId: uuid('prospect_id').notNull().references(() => lbProspects.id),
  decision: text('decision').notNull(),
  reasonCode: text('reason_code'),
  note: text('note'),
  snoozeUntil: date('snooze_until'),
  decidedBy: text('decided_by').notNull(),
  decidedAt: timestamp('decided_at', { withTimezone: true }).notNull().defaultNow(),
  leadId: uuid('lead_id'),
  scoreId: uuid('score_id').references(() => lbProspectScores.id),
});

// lb_sender_identities
export const lbSenderIdentities = pgTable('lb_sender_identities', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  countryCode: char('country_code', { length: 2 }).notNull().references(() => lbCountryProfiles.countryCode),
  label: text('label').notNull(),
  fromName: text('from_name').notNull(),
  fromEmail: text('from_email').notNull(),
  replyTo: text('reply_to'),
  legalName: text('legal_name'),
  postalAddress: text('postal_address'),
  contactPhone: text('contact_phone'),
  complaintsContact: text('complaints_contact'),
  optoutEmail: text('optout_email'),
  transport: senderTransportEnum('transport').notNull().default('dry_run'),
  smtpSecretRef: text('smtp_secret_ref'),
  imapSecretRef: text('imap_secret_ref'),
  spfOk: boolean('spf_ok').notNull().default(false),
  dkimOk: boolean('dkim_ok').notNull().default(false),
  dmarcOk: boolean('dmarc_ok').notNull().default(false),
  authCheckedAt: timestamp('auth_checked_at', { withTimezone: true }),
  dailyCap: integer('daily_cap').notNull().default(30),
  status: senderStatusEnum('status').notNull().default('draft'),
}, (table) => ({
  senderActiveCheck: check('sender_active_check', sql`(status <> 'active' OR (legal_name IS NOT NULL AND postal_address IS NOT NULL AND spf_ok AND dkim_ok AND dmarc_ok))`),
}));

// lb_templates
export const lbTemplates = pgTable('lb_templates', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  countryCode: char('country_code', { length: 2 }).notNull(),
  language: text('language').notNull(),
  name: text('name').notNull(),
  channel: messageChannelEnum('channel').notNull(),
  subject: text('subject'),
  bodyText: text('body_text').notNull(),
  bodyHtml: text('body_html'),
  requiredTokens: text('required_tokens').array().notNull().default(sql`'{}'`),
  version: integer('version').notNull().default(1),
  status: templateStatusEnum('status').notNull().default('draft'),
  approvedBy: text('approved_by'),
  approvedAt: timestamp('approved_at', { withTimezone: true }),
  contentHash: text('content_hash').notNull(),
}, (table) => ({
  templateUnique: uniqueIndex('templates_unique').on(table.countryCode, table.name, table.language, table.version),
}));

// lb_sequences
export const lbSequences = pgTable('lb_sequences', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  countryCode: char('country_code', { length: 2 }).notNull(),
  name: text('name').notNull(),
  status: sequenceStatusEnum('status').notNull().default('draft'),
  senderIdentityId: uuid('sender_identity_id').notNull().references(() => lbSenderIdentities.id),
  targeting: jsonb('targeting').notNull(),
  allowedBases: text('allowed_bases').array().notNull(),
  sendWindow: jsonb('send_window').notNull(),
  dailyCap: integer('daily_cap').notNull().default(20),
  perDomainDailyCap: integer('per_domain_daily_cap').notNull().default(1),
  maxTouches90d: integer('max_touches_90d').notNull().default(3),
  stopOnReply: boolean('stop_on_reply').notNull().default(true),
  tracking: jsonb('tracking').notNull().default(sql`'{"opens":false,"clicks":true}'`),
  autoSend: boolean('auto_send').notNull().default(false),
  autoSendScope: autoSendScopeEnum('auto_send_scope').notNull().default('followups_only'),
  autoSendEnabledBy: text('auto_send_enabled_by'),
  autoSendEnabledAt: timestamp('auto_send_enabled_at', { withTimezone: true }),
  autoSendAck: text('auto_send_ack'),
  policyVersion: integer('policy_version'),
  createdBy: text('created_by'),
}, (table) => ({
  autoSendCheck: check('sequence_auto_send_check', sql`(NOT auto_send OR (auto_send_enabled_by IS NOT NULL AND auto_send_enabled_at IS NOT NULL AND auto_send_ack IS NOT NULL))`),
}));

// lb_sequence_steps
export const lbSequenceSteps = pgTable('lb_sequence_steps', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  sequenceId: uuid('sequence_id').notNull().references(() => lbSequences.id, { onDelete: 'cascade' }),
  stepIndex: integer('step_index').notNull(),
  channel: messageChannelEnum('channel').notNull(),
  delayBusinessDays: integer('delay_business_days').notNull().default(0),
  templateId: uuid('template_id').notNull().references(() => lbTemplates.id),
}, (table) => ({
  stepUnique: uniqueIndex('sequence_steps_unique').on(table.sequenceId, table.stepIndex),
}));

// lb_consent_records
export const lbConsentRecords = pgTable('lb_consent_records', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  countryCode: char('country_code', { length: 2 }).notNull(),
  contactId: uuid('contact_id').references(() => lbProspectContacts.id),
  emailNorm: text('email_norm'),
  basis: consentBasisEnum('basis').notNull(),
  purpose: text('purpose').notNull().default('b2b_it_services_outreach'),
  evidenceType: text('evidence_type').notNull(),
  evidence: jsonb('evidence').notNull(),
  obtainedAt: timestamp('obtained_at', { withTimezone: true }).notNull(),
  obtainedBy: text('obtained_by'),
  withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }),
  withdrawalSource: text('withdrawal_source'),
  policyVersion: integer('policy_version').notNull(),
}, (table) => ({
  consentEmailIdx: index('consent_records_email_idx').on(table.emailNorm),
  consentContactIdx: index('consent_records_contact_idx').on(table.contactId),
}));

// lb_dnc_entries
export const lbDncEntries = pgTable('lb_dnc_entries', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  scopeCountry: char('scope_country', { length: 2 }),
  matchType: text('match_type').notNull(),
  valueNorm: text('value_norm').notNull(),
  valueIsHash: boolean('value_is_hash').notNull().default(false),
  reason: dncReasonEnum('reason').notNull(),
  source: dncSourceEnum('source').notNull(),
  note: text('note'),
  addedBy: text('added_by'),
  addedAt: timestamp('added_at', { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
}, (table) => ({
  dncUnique: uniqueIndex('dnc_entries_unique').on(sql`coalesce(${table.scopeCountry}, '**')`, table.matchType, table.valueNorm),
  dncMatchIdx: index('dnc_entries_match_idx').on(table.matchType, table.valueNorm),
}));

// lb_enrollments
export const lbEnrollments = pgTable('lb_enrollments', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  sequenceId: uuid('sequence_id').notNull().references(() => lbSequences.id),
  prospectId: uuid('prospect_id').notNull().references(() => lbProspects.id),
  contactId: uuid('contact_id').notNull().references(() => lbProspectContacts.id),
  consentRecordId: uuid('consent_record_id').notNull().references(() => lbConsentRecords.id),
  status: enrollmentStatusEnum('status').notNull().default('pending_review'),
  stopReason: text('stop_reason'),
  currentStep: integer('current_step').notNull().default(0),
  nextActionAt: timestamp('next_action_at', { withTimezone: true }),
  enrolledBy: text('enrolled_by').notNull(),
}, (table) => ({
  enrollmentUnique: uniqueIndex('enrollments_unique').on(table.sequenceId, table.contactId),
}));

// lb_messages
export const lbMessages = pgTable('lb_messages', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  enrollmentId: uuid('enrollment_id').notNull().references(() => lbEnrollments.id),
  stepId: uuid('step_id').notNull().references(() => lbSequenceSteps.id),
  prospectId: uuid('prospect_id').notNull().references(() => lbProspects.id),
  contactId: uuid('contact_id').notNull().references(() => lbProspectContacts.id),
  channel: messageChannelEnum('channel').notNull(),
  toEmailNorm: text('to_email_norm'),
  senderIdentityId: uuid('sender_identity_id').notNull().references(() => lbSenderIdentities.id),
  status: messageStatusEnum('status').notNull().default('draft'),
  approvalMode: approvalModeEnum('approval_mode'),
  approvedBy: text('approved_by'),
  approvedAt: timestamp('approved_at', { withTimezone: true }),
  autoSequenceId: uuid('auto_sequence_id').references(() => lbSequences.id),
  reviewNote: text('review_note'),
  edited: boolean('edited').notNull().default(false),
  subject: text('subject'),
  bodyText: text('body_text'),
  bodyHtml: text('body_html'),
  templateId: uuid('template_id').references(() => lbTemplates.id),
  templateVersion: integer('template_version'),
  tokens: jsonb('tokens').notNull().default(sql`'{}'`),
  personalizationReasons: jsonb('personalization_reasons').notNull().default(sql`'[]'`),
  renderedHash: text('rendered_hash'),
  rfcMessageId: text('rfc_message_id').unique(),
  providerMessageId: text('provider_message_id'),
  scheduledFor: timestamp('scheduled_for', { withTimezone: true }),
  sentAt: timestamp('sent_at', { withTimezone: true }),
  error: text('error'),
}, (table) => ({
  messageStatusIdx: index('messages_status_idx').on(table.status, table.scheduledFor),
  messageProspectIdx: index('messages_prospect_idx').on(table.prospectId),
  messageToIdx: index('messages_to_idx').on(table.toEmailNorm),
  messageCheck: check('message_approval_check', sql`(status NOT IN ('approved','scheduled','sending','sent') OR (approval_mode = 'human' AND approved_by IS NOT NULL) OR (approval_mode = 'automation' AND auto_sequence_id IS NOT NULL))`),
}));

// lb_message_events
export const lbMessageEvents = pgTable('lb_message_events', {
  id: serial('id').primaryKey(),
  messageId: uuid('message_id').notNull().references(() => lbMessages.id),
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
  type: messageEventTypeEnum('type').notNull(),
  url: text('url'),
  isMachine: boolean('is_machine').notNull().default(false),
  payload: jsonb('payload').notNull().default(sql`'{}'`),
  dedupeKey: text('dedupe_key').unique(),
});

// lb_gate_decisions
export const lbGateDecisions = pgTable('lb_gate_decisions', {
  id: serial('id').primaryKey(),
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
  stage: gateStageEnum('stage').notNull(),
  prospectId: uuid('prospect_id').references(() => lbProspects.id),
  contactId: uuid('contact_id').references(() => lbProspectContacts.id),
  messageId: uuid('message_id').references(() => lbMessages.id),
  allowed: boolean('allowed').notNull(),
  reasons: jsonb('reasons').notNull(),
  policyVersion: integer('policy_version'),
  consentRecordId: uuid('consent_record_id').references(() => lbConsentRecords.id),
});

// lb_audit_log
export const lbAuditLog = pgTable('lb_audit_log', {
  id: serial('id').primaryKey(),
  at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
  actorType: actorTypeEnum('actor_type').notNull(),
  actorId: text('actor_id'),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  countryCode: char('country_code', { length: 2 }),
  before: jsonb('before'),
  after: jsonb('after'),
  requestId: text('request_id'),
});

// lb_privacy_requests
export const lbPrivacyRequests = pgTable('lb_privacy_requests', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  countryCode: char('country_code', { length: 2 }).notNull(),
  kind: privacyKindEnum('kind').notNull(),
  subjectHash: text('subject_hash').notNull(),
  subjectHint: text('subject_hint'),
  receivedVia: privacyReceivedViaEnum('received_via').notNull(),
  receivedAt: timestamp('received_at', { withTimezone: true }).notNull().defaultNow(),
  dueAt: timestamp('due_at', { withTimezone: true }).notNull(),
  status: privacyStatusEnum('status').notNull().default('open'),
  handledBy: text('handled_by'),
  handledAt: timestamp('handled_at', { withTimezone: true }),
  outcome: jsonb('outcome'),
});

// lb_app_settings
export const lbAppSettings = pgTable('lb_app_settings', {
  scope: text('scope').notNull(),
  key: text('key').notNull(),
  value: jsonb('value').notNull(),
  updatedBy: text('updated_by'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  pk: sql`PRIMARY KEY (${table.scope}, ${table.key})`,
}));

// lb_admin_ip_allowlist
export const lbAdminIpAllowlist = pgTable('lb_admin_ip_allowlist', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  ipAddress: text('ip_address').notNull().unique(),
  label: text('label'),
  addedBy: text('added_by'),
  addedAt: timestamp('added_at', { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  active: boolean('active').notNull().default(true),
});

// lb_public_tokens
export const lbPublicTokens = pgTable('lb_public_tokens', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  token: text('token').notNull().unique(),
  kind: text('kind').notNull(),
  countryCode: char('country_code', { length: 2 }),
  prospectId: uuid('prospect_id').references(() => lbProspects.id),
  contactId: uuid('contact_id').references(() => lbProspectContacts.id),
  emailNorm: text('email_norm'),
  businessName: text('business_name'),
  maskedEmail: text('masked_email'),
  usedAt: timestamp('used_at', { withTimezone: true }),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  kindIdx: index('public_tokens_kind_idx').on(table.kind, table.emailNorm),
}));

// lb_api_rate_limit
export const lbApiRateLimit = pgTable('lb_api_rate_limit', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  ipAddress: text('ip_address').notNull(),
  endpoint: text('endpoint').notNull(),
  count: integer('count').notNull().default(1),
  windowStart: timestamp('window_start', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({
  ipEndpointIdx: index('rate_limit_ip_endpoint_idx').on(table.ipAddress, table.endpoint),
}));
