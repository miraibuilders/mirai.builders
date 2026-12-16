CREATE TABLE IF NOT EXISTS contact_requests (
  id text PRIMARY KEY,
  ticket_id text NOT NULL UNIQUE,
  name text NOT NULL,
  company text NOT NULL DEFAULT '',
  email text NOT NULL,
  phone text NOT NULL DEFAULT '',
  topics jsonb NOT NULL DEFAULT '[]'::jsonb,
  message text NOT NULL,
  preferred_language text NOT NULL DEFAULT 'ja',
  status text NOT NULL DEFAULT 'new',
  promoted_lead_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contact_requests_created_at ON contact_requests (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_requests_status ON contact_requests (status);
CREATE INDEX IF NOT EXISTS idx_contact_requests_email ON contact_requests (email);
