-- Health check requests/reports (idempotent)

CREATE TABLE IF NOT EXISTS health_check_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_id text NOT NULL UNIQUE,
  report_token text NOT NULL UNIQUE,
  domain text NOT NULL,
  normalized_url text NOT NULL,
  email text NOT NULL,
  locale text NOT NULL DEFAULT 'ja',
  status text NOT NULL DEFAULT 'queued',
  overall_grade text,
  summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  checks jsonb NOT NULL DEFAULT '[]'::jsonb,
  lighthouse jsonb NOT NULL DEFAULT '{}'::jsonb,
  report_html text,
  error text,
  requested_ip text,
  user_agent text,
  email_status text NOT NULL DEFAULT 'pending',
  email_sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS health_check_requests_created_at_idx ON health_check_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS health_check_requests_status_idx ON health_check_requests(status);
CREATE INDEX IF NOT EXISTS health_check_requests_domain_idx ON health_check_requests(domain);
