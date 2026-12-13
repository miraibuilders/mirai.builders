-- Public opt-out / opt-in token store (idempotent)
CREATE TABLE IF NOT EXISTS lb_public_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text NOT NULL UNIQUE,
  kind text NOT NULL,
  country_code char(2),
  prospect_id uuid REFERENCES lb_prospects(id),
  contact_id uuid REFERENCES lb_prospect_contacts(id),
  email_norm text,
  business_name text,
  masked_email text,
  used_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS public_tokens_kind_idx ON lb_public_tokens(kind, email_norm);
