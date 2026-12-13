-- MIRAI Lab Lead Bot - Initial Migration
-- Generated from db/schema/leadbot.ts
-- Run with: psql -d mirai_lab -f db/migrations/001_initial.sql

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- lb_country_profiles
CREATE TABLE IF NOT EXISTS lb_country_profiles (
  country_code char(2) PRIMARY KEY,
  name text NOT NULL,
  enabled boolean NOT NULL DEFAULT false,
  default_locale text NOT NULL,
  timezone text NOT NULL,
  profile jsonb NOT NULL,
  profile_version int NOT NULL DEFAULT 1,
  legal_review jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- lb_sources
CREATE TABLE IF NOT EXISTS lb_sources (
  id text PRIMARY KEY,
  country_code char(2) NOT NULL REFERENCES lb_country_profiles(country_code),
  category text NOT NULL CHECK (category IN ('registry','directory','mapping','web','import')),
  name text NOT NULL,
  adapter_key text NOT NULL,
  mode text NOT NULL CHECK (mode IN ('api','bulk_file','manual_import','crawl')),
  status text NOT NULL DEFAULT 'needs_review' CHECK (status IN ('needs_review','enabled','paused','excluded')),
  priority int NOT NULL DEFAULT 50,
  licence text,
  licence_url text,
  attribution_text text,
  terms_url text,
  rate_limit_rps numeric(6,3),
  daily_quota int,
  monthly_budget_jpy int NOT NULL DEFAULT 0,
  evaluation jsonb NOT NULL DEFAULT '{}',
  circuit_state text NOT NULL DEFAULT 'closed' CHECK (circuit_state IN ('closed','open','half_open')),
  circuit_opened_at timestamptz,
  consecutive_failures int NOT NULL DEFAULT 0,
  enabled_by text,
  enabled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT status_enabled_check CHECK (status <> 'enabled' OR (enabled_by IS NOT NULL AND enabled_at IS NOT NULL))
);

-- lb_source_terms_snapshots
CREATE TABLE IF NOT EXISTS lb_source_terms_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id text NOT NULL REFERENCES lb_sources(id),
  fetched_at timestamptz NOT NULL,
  url text NOT NULL,
  content_hash text NOT NULL,
  content_text text NOT NULL,
  http_status int,
  decision text CHECK (decision IN ('approved','rejected','needs_counsel')),
  reviewed_by text,
  reviewed_at timestamptz,
  notes text
);
CREATE UNIQUE INDEX IF NOT EXISTS source_terms_source_hash_unique ON lb_source_terms_snapshots(source_id, content_hash);

-- lb_source_runs
CREATE TABLE IF NOT EXISTS lb_source_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id text NOT NULL REFERENCES lb_sources(id),
  country_code char(2) NOT NULL,
  kind text NOT NULL,
  status text NOT NULL DEFAULT 'running' CHECK (status IN ('running','succeeded','partial','failed','aborted')),
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  release_label text,
  params jsonb NOT NULL DEFAULT '{}',
  cursor jsonb,
  seen int NOT NULL DEFAULT 0,
  created int NOT NULL DEFAULT 0,
  updated int NOT NULL DEFAULT 0,
  rejected int NOT NULL DEFAULT 0,
  errors int NOT NULL DEFAULT 0,
  error_summary text
);

-- lb_http_log
CREATE TABLE IF NOT EXISTS lb_http_log (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  host text NOT NULL,
  url text NOT NULL,
  method text NOT NULL DEFAULT 'GET',
  purpose text NOT NULL CHECK (purpose IN ('registry_api','site_check','contact_extract','terms_snapshot','search_api','robots')),
  source_id text,
  prospect_id uuid,
  status int,
  robots_allowed boolean,
  user_agent text,
  duration_ms int,
  bytes int,
  error text
);
CREATE INDEX IF NOT EXISTS http_log_host_idx ON lb_http_log(host, at DESC);
CREATE INDEX IF NOT EXISTS http_log_source_idx ON lb_http_log(source_id, at DESC);

-- lb_host_policies
CREATE TABLE IF NOT EXISTS lb_host_policies (
  host text PRIMARY KEY,
  robots_txt text,
  robots_fetched_at timestamptz,
  robots_expires_at timestamptz,
  disallow_all boolean NOT NULL DEFAULT false,
  crawl_delay_ms int NOT NULL DEFAULT 5000,
  next_allowed_at timestamptz NOT NULL DEFAULT now(),
  failure_streak int NOT NULL DEFAULT 0,
  blocked_until timestamptz
);

-- lb_prospects
CREATE TABLE IF NOT EXISTS lb_prospects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code char(2) NOT NULL REFERENCES lb_country_profiles(country_code),
  status text NOT NULL DEFAULT 'discovered' CHECK (status IN ('discovered','enriching','needs_review','confirmed','rejected','snoozed','merged','suppressed','archived')),
  corp_id_scheme text,
  corp_id text,
  entity_kind text NOT NULL DEFAULT 'unknown' CHECK (entity_kind IN ('corporation','foreign_company_branch','association','sole_proprietor','unknown')),
  name text NOT NULL,
  name_core text NOT NULL,
  legal_form text,
  name_kana text,
  name_en text,
  segment text,
  segment_matched_by text,
  tags text[] NOT NULL DEFAULT '{}',
  industry_scheme text,
  industry_code text,
  industry_label text,
  employee_count int,
  employee_basis text CHECK (employee_basis IN ('registry','directory','operator','estimate')),
  capital_amount bigint,
  registered_on date,
  founded_on date,
  postal_code text,
  region_code text,
  city text,
  address_line text,
  address_norm text,
  lat double precision,
  lng double precision,
  geohash5 text,
  phone_e164 text,
  website_status text NOT NULL DEFAULT 'unknown' CHECK (website_status IN ('has_site','no_site','social_only','dead','parked','unknown')),
  website_basis jsonb NOT NULL DEFAULT '{}',
  site_kind text CHECK (site_kind IN ('own_domain','builder_subdomain','blog_platform')),
  primary_domain text,
  social_links jsonb NOT NULL DEFAULT '[]',
  operating_status text NOT NULL DEFAULT 'unknown' CHECK (operating_status IN ('open','closed','dissolved','unknown')),
  dedup_key text NOT NULL,
  merged_into uuid REFERENCES lb_prospects(id),
  lead_id uuid, -- FK to existing leads table (additive column)
  score_total numeric(5,2),
  score_tier text,
  score_confidence numeric(3,2),
  score_potential numeric(5,2),
  score_stale boolean NOT NULL DEFAULT true,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  last_enriched_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS prospects_corp_uq ON lb_prospects(country_code, corp_id_scheme, corp_id) WHERE corp_id IS NOT NULL AND merged_into IS NULL;
CREATE INDEX IF NOT EXISTS prospects_status_idx ON lb_prospects(country_code, status, score_tier);
CREATE INDEX IF NOT EXISTS prospects_region_idx ON lb_prospects(country_code, region_code, segment);
CREATE INDEX IF NOT EXISTS prospects_dedup_idx ON lb_prospects(dedup_key);
CREATE INDEX IF NOT EXISTS prospects_primary_domain_idx ON lb_prospects(primary_domain);
CREATE INDEX IF NOT EXISTS prospects_phone_idx ON lb_prospects(phone_e164);
CREATE INDEX IF NOT EXISTS prospects_geohash_idx ON lb_prospects(geohash5);
CREATE INDEX IF NOT EXISTS prospects_name_trgm ON lb_prospects USING gin (name_core gin_trgm_ops);

-- lb_prospect_source_records
CREATE TABLE IF NOT EXISTS lb_prospect_source_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid REFERENCES lb_prospects(id),
  source_id text NOT NULL REFERENCES lb_sources(id),
  source_record_id text NOT NULL,
  source_url text,
  run_id uuid REFERENCES lb_source_runs(id),
  fetched_at timestamptz NOT NULL,
  licence text NOT NULL,
  attribution text,
  terms_snapshot_id uuid REFERENCES lb_source_terms_snapshots(id),
  payload_hash text NOT NULL,
  normalized jsonb NOT NULL,
  raw jsonb,
  match_method text CHECK (match_method IN ('corp_id','domain','phone_name','address_name','geo_name','operator','new')),
  match_confidence numeric(3,2),
  is_current boolean NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX IF NOT EXISTS source_records_unique ON lb_prospect_source_records(source_id, source_record_id, payload_hash);
CREATE INDEX IF NOT EXISTS source_records_prospect_idx ON lb_prospect_source_records(prospect_id);
CREATE INDEX IF NOT EXISTS source_records_source_idx ON lb_prospect_source_records(source_id, source_record_id);

-- lb_prospect_field_provenance
CREATE TABLE IF NOT EXISTS lb_prospect_field_provenance (
  prospect_id uuid NOT NULL REFERENCES lb_prospects(id),
  field text NOT NULL,
  value jsonb,
  source_record_id uuid REFERENCES lb_prospect_source_records(id),
  confidence numeric(3,2) NOT NULL,
  observed_at timestamptz NOT NULL,
  locked boolean NOT NULL DEFAULT false,
  candidates jsonb NOT NULL DEFAULT '[]',
  PRIMARY KEY (prospect_id, field)
);

-- lb_prospect_domains
CREATE TABLE IF NOT EXISTS lb_prospect_domains (
  prospect_id uuid NOT NULL REFERENCES lb_prospects(id),
  domain text NOT NULL,
  url text,
  found_via text NOT NULL CHECK (found_via IN ('registry','directory','map','search','operator')),
  verification text NOT NULL DEFAULT 'unverified' CHECK (verification IN ('unverified','verified','rejected')),
  evidence jsonb NOT NULL DEFAULT '[]',
  site_kind text,
  is_primary boolean NOT NULL DEFAULT false,
  http_status int,
  last_checked_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS prospect_domains_unique ON lb_prospect_domains(prospect_id, domain);
CREATE INDEX IF NOT EXISTS prospect_domains_domain_idx ON lb_prospect_domains(domain);

-- lb_prospect_contacts
CREATE TABLE IF NOT EXISTS lb_prospect_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES lb_prospects(id),
  kind text NOT NULL CHECK (kind IN ('email','phone','form_url','postal')),
  value text NOT NULL,
  value_norm text NOT NULL,
  role_based boolean,
  personal_name_like boolean NOT NULL DEFAULT false,
  found_via text NOT NULL CHECK (found_via IN ('own_website','registry','map','directory','operator')),
  found_on_url text,
  published_for_business boolean NOT NULL DEFAULT false,
  no_solicitation_notice boolean NOT NULL DEFAULT false,
  notice_excerpt text,
  evidence jsonb NOT NULL DEFAULT '{}',
  verification text NOT NULL DEFAULT 'unverified' CHECK (verification IN ('unverified','syntax_ok','mx_ok','bounced','replied')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suppressed','invalid','erased')),
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS contacts_unique ON lb_prospect_contacts(prospect_id, kind, value_norm);
CREATE INDEX IF NOT EXISTS contacts_kind_norm_idx ON lb_prospect_contacts(kind, value_norm);

-- lb_merge_candidates
CREATE TABLE IF NOT EXISTS lb_merge_candidates (
  a_id uuid NOT NULL REFERENCES lb_prospects(id),
  b_id uuid NOT NULL REFERENCES lb_prospects(id),
  similarity numeric(3,2) NOT NULL,
  reasons jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','merged','not_duplicate')),
  decided_by text,
  decided_at timestamptz,
  CHECK (a_id < b_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS merge_candidates_unique ON lb_merge_candidates(a_id, b_id);

-- lb_website_checks
CREATE TABLE IF NOT EXISTS lb_website_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES lb_prospects(id),
  domain text NOT NULL,
  scanner_version text NOT NULL,
  started_at timestamptz NOT NULL,
  finished_at timestamptz,
  status text NOT NULL CHECK (status IN ('ok','dns_fail','tcp_fail','tls_fail','http_error','robots_blocked','timeout','parked')),
  final_url text,
  http_status int,
  redirect_chain jsonb,
  tls jsonb,
  security_headers jsonb,
  dns jsonb,
  tech jsonb,
  https_ok boolean,
  has_viewport_meta boolean,
  copyright_year_max int,
  generator text,
  pages_fetched int NOT NULL DEFAULT 0,
  summary jsonb NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS website_checks_idx ON lb_website_checks(prospect_id, started_at DESC);

-- lb_website_findings
CREATE TABLE IF NOT EXISTS lb_website_findings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  check_id uuid NOT NULL REFERENCES lb_website_checks(id),
  prospect_id uuid NOT NULL REFERENCES lb_prospects(id),
  code text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('info','low','medium','high')),
  category text NOT NULL CHECK (category IN ('availability','tls','headers','dns','content','tech','performance')),
  evidence jsonb NOT NULL,
  observed_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS website_findings_idx ON lb_website_findings(prospect_id, code);

-- lb_signals
CREATE TABLE IF NOT EXISTS lb_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES lb_prospects(id),
  code text NOT NULL,
  service_line text NOT NULL CHECK (service_line IN ('website_build','website_redesign','health_check','legacy_migration','internal_systems','retainer')),
  evidence_class text NOT NULL CHECK (evidence_class IN ('web_check','registry','map','hiring','operator')),
  strength numeric(3,2) NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','stale','resolved')),
  evidence jsonb NOT NULL,
  observed_at timestamptz NOT NULL,
  detector_version int NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS signals_unique ON lb_signals(prospect_id, code);

-- lb_scoring_configs
CREATE TABLE IF NOT EXISTS lb_scoring_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code char(2) REFERENCES lb_country_profiles(country_code),
  name text NOT NULL,
  version int NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','archived')),
  config jsonb NOT NULL,
  change_note text,
  created_by text,
  activated_by text,
  activated_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS scoring_configs_version_unique ON lb_scoring_configs(coalesce(country_code, '**'), version);
CREATE UNIQUE INDEX IF NOT EXISTS scoring_configs_active_unique ON lb_scoring_configs(coalesce(country_code, '**')) WHERE status = 'active';

-- lb_prospect_scores
CREATE TABLE IF NOT EXISTS lb_prospect_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES lb_prospects(id),
  config_id uuid NOT NULL REFERENCES lb_scoring_configs(id),
  computed_at timestamptz NOT NULL DEFAULT now(),
  total numeric(5,2),
  tier text NOT NULL,
  confidence numeric(3,2) NOT NULL,
  potential numeric(5,2),
  breakdown jsonb NOT NULL,
  inputs_hash text NOT NULL,
  is_current boolean NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX IF NOT EXISTS prospect_scores_current_unique ON lb_prospect_scores(prospect_id) WHERE is_current;

-- lb_review_decisions
CREATE TABLE IF NOT EXISTS lb_review_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES lb_prospects(id),
  decision text NOT NULL CHECK (decision IN ('confirm','reject','snooze','needs_info','not_duplicate')),
  reason_code text,
  note text,
  snooze_until date,
  decided_by text NOT NULL,
  decided_at timestamptz NOT NULL DEFAULT now(),
  lead_id uuid,
  score_id uuid REFERENCES lb_prospect_scores(id)
);

-- lb_sender_identities
CREATE TABLE IF NOT EXISTS lb_sender_identities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code char(2) NOT NULL REFERENCES lb_country_profiles(country_code),
  label text NOT NULL,
  from_name text NOT NULL,
  from_email text NOT NULL,
  reply_to text,
  legal_name text,
  postal_address text,
  contact_phone text,
  complaints_contact text,
  optout_email text,
  transport text NOT NULL DEFAULT 'dry_run' CHECK (transport IN ('dry_run','smtp','ses')),
  smtp_secret_ref text,
  imap_secret_ref text,
  spf_ok boolean NOT NULL DEFAULT false,
  dkim_ok boolean NOT NULL DEFAULT false,
  dmarc_ok boolean NOT NULL DEFAULT false,
  auth_checked_at timestamptz,
  daily_cap int NOT NULL DEFAULT 30,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','suspended')),
  CONSTRAINT sender_active_check CHECK (status <> 'active' OR (legal_name IS NOT NULL AND postal_address IS NOT NULL AND spf_ok AND dkim_ok AND dmarc_ok))
);

-- lb_templates
CREATE TABLE IF NOT EXISTS lb_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code char(2) NOT NULL,
  language text NOT NULL,
  name text NOT NULL,
  channel text NOT NULL CHECK (channel IN ('email','letter')),
  subject text,
  body_text text NOT NULL,
  body_html text,
  required_tokens text[] NOT NULL DEFAULT '{}',
  version int NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','archived')),
  approved_by text,
  approved_at timestamptz,
  content_hash text NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS templates_unique ON lb_templates(country_code, name, language, version);

-- lb_sequences
CREATE TABLE IF NOT EXISTS lb_sequences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code char(2) NOT NULL,
  name text NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','paused','archived')),
  sender_identity_id uuid NOT NULL REFERENCES lb_sender_identities(id),
  targeting jsonb NOT NULL,
  allowed_bases text[] NOT NULL,
  send_window jsonb NOT NULL,
  daily_cap int NOT NULL DEFAULT 20,
  per_domain_daily_cap int NOT NULL DEFAULT 1,
  max_touches_90d int NOT NULL DEFAULT 3,
  stop_on_reply boolean NOT NULL DEFAULT true,
  tracking jsonb NOT NULL DEFAULT '{"opens":false,"clicks":true}',
  auto_send boolean NOT NULL DEFAULT false,
  auto_send_scope text NOT NULL DEFAULT 'followups_only' CHECK (auto_send_scope IN ('followups_only','all_steps')),
  auto_send_enabled_by text,
  auto_send_enabled_at timestamptz,
  auto_send_ack text,
  policy_version int,
  created_by text,
  CONSTRAINT sequence_auto_send_check CHECK (NOT auto_send OR (auto_send_enabled_by IS NOT NULL AND auto_send_enabled_at IS NOT NULL AND auto_send_ack IS NOT NULL))
);

-- lb_sequence_steps
CREATE TABLE IF NOT EXISTS lb_sequence_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sequence_id uuid NOT NULL REFERENCES lb_sequences(id) ON DELETE CASCADE,
  step_index int NOT NULL,
  channel text NOT NULL CHECK (channel IN ('email','letter')),
  delay_business_days int NOT NULL DEFAULT 0,
  template_id uuid NOT NULL REFERENCES lb_templates(id)
);
CREATE UNIQUE INDEX IF NOT EXISTS sequence_steps_unique ON lb_sequence_steps(sequence_id, step_index);

-- lb_consent_records
CREATE TABLE IF NOT EXISTS lb_consent_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code char(2) NOT NULL,
  contact_id uuid REFERENCES lb_prospect_contacts(id),
  email_norm text,
  basis text NOT NULL CHECK (basis IN ('opt_in_explicit','business_card','existing_relationship','published_business_address','legitimate_interest_b2b')),
  purpose text NOT NULL DEFAULT 'b2b_it_services_outreach',
  evidence_type text NOT NULL,
  evidence jsonb NOT NULL,
  obtained_at timestamptz NOT NULL,
  obtained_by text,
  withdrawn_at timestamptz,
  withdrawal_source text,
  policy_version int NOT NULL
);
CREATE INDEX IF NOT EXISTS consent_records_email_idx ON lb_consent_records(email_norm);
CREATE INDEX IF NOT EXISTS consent_records_contact_idx ON lb_consent_records(contact_id);

-- lb_dnc_entries
CREATE TABLE IF NOT EXISTS lb_dnc_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope_country char(2),
  match_type text NOT NULL CHECK (match_type IN ('email','email_domain','domain','phone','corp_id','prospect_id')),
  value_norm text NOT NULL,
  value_is_hash boolean NOT NULL DEFAULT false,
  reason text NOT NULL CHECK (reason IN ('unsubscribed','complaint','hard_bounce','requested_deletion','no_solicitation_notice','operator_added','legal_hold','existing_customer','competitor','replied_not_interested')),
  source text NOT NULL CHECK (source IN ('unsubscribe_link','reply_classifier','bounce_processor','feedback_loop','website_notice','manual','import')),
  note text,
  added_by text,
  added_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS dnc_entries_unique ON lb_dnc_entries(coalesce(scope_country, '**'), match_type, value_norm);
CREATE INDEX IF NOT EXISTS dnc_entries_match_idx ON lb_dnc_entries(match_type, value_norm);

-- lb_enrollments
CREATE TABLE IF NOT EXISTS lb_enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sequence_id uuid NOT NULL REFERENCES lb_sequences(id),
  prospect_id uuid NOT NULL REFERENCES lb_prospects(id),
  contact_id uuid NOT NULL REFERENCES lb_prospect_contacts(id),
  consent_record_id uuid NOT NULL REFERENCES lb_consent_records(id),
  status text NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review','active','paused','completed','stopped')),
  stop_reason text CHECK (stop_reason IN ('reply','unsubscribe','bounce','dnc','operator','error','completed')),
  current_step int NOT NULL DEFAULT 0,
  next_action_at timestamptz,
  enrolled_by text NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS enrollments_unique ON lb_enrollments(sequence_id, contact_id);

-- lb_messages
CREATE TABLE IF NOT EXISTS lb_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL REFERENCES lb_enrollments(id),
  step_id uuid NOT NULL REFERENCES lb_sequence_steps(id),
  prospect_id uuid NOT NULL REFERENCES lb_prospects(id),
  contact_id uuid NOT NULL REFERENCES lb_prospect_contacts(id),
  channel text NOT NULL CHECK (channel IN ('email','letter')),
  to_email_norm text,
  sender_identity_id uuid NOT NULL REFERENCES lb_sender_identities(id),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','pending_review','approved','scheduled','sending','sent','bounced','failed','cancelled','suppressed')),
  approval_mode text CHECK (approval_mode IN ('human','automation')),
  approved_by text,
  approved_at timestamptz,
  auto_sequence_id uuid REFERENCES lb_sequences(id),
  review_note text,
  edited boolean NOT NULL DEFAULT false,
  subject text,
  body_text text,
  body_html text,
  template_id uuid REFERENCES lb_templates(id),
  template_version int,
  tokens jsonb NOT NULL DEFAULT '{}',
  personalization_reasons jsonb NOT NULL DEFAULT '[]',
  rendered_hash text,
  rfc_message_id text UNIQUE,
  provider_message_id text,
  scheduled_for timestamptz,
  sent_at timestamptz,
  error text,
  CONSTRAINT message_approval_check CHECK (
    status NOT IN ('approved','scheduled','sending','sent')
    OR (approval_mode = 'human' AND approved_by IS NOT NULL)
    OR (approval_mode = 'automation' AND auto_sequence_id IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS messages_status_idx ON lb_messages(status, scheduled_for);
CREATE INDEX IF NOT EXISTS messages_prospect_idx ON lb_messages(prospect_id);
CREATE INDEX IF NOT EXISTS messages_to_idx ON lb_messages(to_email_norm);

-- lb_message_events
CREATE TABLE IF NOT EXISTS lb_message_events (
  id bigserial PRIMARY KEY,
  message_id uuid NOT NULL REFERENCES lb_messages(id),
  at timestamptz NOT NULL DEFAULT now(),
  type text NOT NULL CHECK (type IN ('queued','sent','deferred','bounce_soft','bounce_hard','complaint','open','click','reply','unsubscribe')),
  url text,
  is_machine boolean NOT NULL DEFAULT false,
  payload jsonb NOT NULL DEFAULT '{}',
  dedupe_key text UNIQUE
);

-- lb_gate_decisions
CREATE TABLE IF NOT EXISTS lb_gate_decisions (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  stage text NOT NULL CHECK (stage IN ('enroll','draft','approve','schedule','pre_send','import')),
  prospect_id uuid REFERENCES lb_prospects(id),
  contact_id uuid REFERENCES lb_prospect_contacts(id),
  message_id uuid REFERENCES lb_messages(id),
  allowed boolean NOT NULL,
  reasons jsonb NOT NULL,
  policy_version int,
  consent_record_id uuid REFERENCES lb_consent_records(id)
);

-- lb_audit_log
CREATE TABLE IF NOT EXISTS lb_audit_log (
  id bigserial PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  actor_type text NOT NULL CHECK (actor_type IN ('user','system','worker')),
  actor_id text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  country_code char(2),
  before jsonb,
  after jsonb,
  request_id text
);

-- lb_privacy_requests
CREATE TABLE IF NOT EXISTS lb_privacy_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_code char(2) NOT NULL,
  kind text NOT NULL CHECK (kind IN ('disclosure','correction','cease_use','deletion','opt_out')),
  subject_hash text NOT NULL,
  subject_hint text,
  received_via text NOT NULL CHECK (received_via IN ('email','web','letter','phone')),
  received_at timestamptz NOT NULL DEFAULT now(),
  due_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','done','rejected')),
  handled_by text,
  handled_at timestamptz,
  outcome jsonb
);

-- lb_app_settings
CREATE TABLE IF NOT EXISTS lb_app_settings (
  scope text NOT NULL,
  key text NOT NULL,
  value jsonb NOT NULL,
  updated_by text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (scope, key)
);

-- Triggers
-- T1: append-only for audit_log, message_events, gate_decisions
CREATE OR REPLACE FUNCTION reject_update_delete() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'Table % is append-only. UPDATE and DELETE are prohibited.', TG_TABLE_NAME;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER IF NOT EXISTS lb_audit_log_append_only
  BEFORE UPDATE OR DELETE ON lb_audit_log
  FOR EACH ROW EXECUTE FUNCTION reject_update_delete();

CREATE TRIGGER IF NOT EXISTS lb_message_events_append_only
  BEFORE UPDATE OR DELETE ON lb_message_events
  FOR EACH ROW EXECUTE FUNCTION reject_update_delete();

CREATE TRIGGER IF NOT EXISTS lb_gate_decisions_append_only
  BEFORE UPDATE OR DELETE ON lb_gate_decisions
  FOR EACH ROW EXECUTE FUNCTION reject_update_delete();

-- T2: consent_records - only allow updating withdrawn_at and withdrawal_source once
CREATE OR REPLACE FUNCTION consent_record_guard() RETURNS trigger AS $$
BEGIN
  IF NEW.withdrawn_at IS DISTINCT FROM OLD.withdrawn_at OR NEW.withdrawal_source IS DISTINCT FROM OLD.withdrawal_source THEN
    IF OLD.withdrawn_at IS NOT NULL THEN
      RAISE EXCEPTION 'Consent record already withdrawn; further updates prohibited.';
    END IF;
  ELSIF NEW IS DISTINCT FROM OLD THEN
    RAISE EXCEPTION 'Consent records are append-only; only withdrawn_at and withdrawal_source may be updated.';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER IF NOT EXISTS lb_consent_records_guard
  BEFORE UPDATE ON lb_consent_records
  FOR EACH ROW EXECUTE FUNCTION consent_record_guard();

-- T3: send guard - BEFORE UPDATE on lb_messages when status changes to sending/sent
CREATE OR REPLACE FUNCTION send_guard() RETURNS trigger AS $$
DECLARE
  dnc_match int;
  sender_active boolean;
  kill_switch boolean;
BEGIN
  IF NEW.status IN ('sending','sent') AND NEW.status IS DISTINCT FROM OLD.status THEN
    -- Check kill switch
    SELECT value->>'kill_switch' INTO kill_switch
    FROM lb_app_settings WHERE scope = 'global' AND key = 'email';
    
    IF kill_switch = 'true' THEN
      RAISE EXCEPTION 'Global email kill switch is active';
    END IF;
    
    -- Check sender is active
    SELECT spf_ok AND dkim_ok AND dmarc_ok AND status = 'active' INTO sender_active
    FROM lb_sender_identities WHERE id = NEW.sender_identity_id;
    
    IF NOT sender_active THEN
      RAISE EXCEPTION 'Sender identity is not active or not fully verified';
    END IF;
    
    -- Check DNC
    SELECT COUNT(*) INTO dnc_match
    FROM lb_dnc_entries
    WHERE (
      (match_type = 'email' AND value_norm = NEW.to_email_norm)
      OR (match_type = 'email_domain' AND value_norm = split_part(NEW.to_email_norm, '@', 2))
      OR (match_type = 'prospect_id' AND value_norm = NEW.prospect_id::text)
    );
    
    IF dnc_match > 0 THEN
      RAISE EXCEPTION 'DNC match prevents sending';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER IF NOT EXISTS lb_messages_send_guard
  BEFORE UPDATE ON lb_messages
  FOR EACH ROW EXECUTE FUNCTION send_guard();

-- T4: updated_at maintenance
CREATE OR REPLACE FUNCTION update_updated_at_column() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER IF NOT EXISTS lb_country_profiles_updated_at BEFORE UPDATE ON lb_country_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER IF NOT EXISTS lb_sources_updated_at BEFORE UPDATE ON lb_sources FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER IF NOT EXISTS lb_app_settings_updated_at BEFORE UPDATE ON lb_app_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- lb_admin_ip_allowlist — IP addresses allowed to access admin routes
CREATE TABLE IF NOT EXISTS lb_admin_ip_allowlist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address text NOT NULL UNIQUE,
  label text,
  added_by text,
  added_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  active boolean NOT NULL DEFAULT true
);

-- API rate limit tracking
CREATE TABLE IF NOT EXISTS lb_api_rate_limit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ip_address text NOT NULL,
  endpoint text NOT NULL,
  count int NOT NULL DEFAULT 1,
  window_start timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rate_limit_ip_endpoint_idx ON lb_api_rate_limit(ip_address, endpoint);

-- Additive columns on leads table (existing CRM)
-- ALTER TABLE leads ADD COLUMN IF NOT EXISTS prospect_id uuid UNIQUE REFERENCES lb_prospects(id) ON DELETE SET NULL;
-- ALTER TABLE leads ADD COLUMN IF NOT EXISTS country_code char(2);
