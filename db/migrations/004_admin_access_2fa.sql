-- Admin access invites + TOTP two-factor authentication (idempotent)

ALTER TABLE "user" ADD COLUMN IF NOT EXISTS two_factor_enabled boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS two_factor (
  id text PRIMARY KEY,
  secret text NOT NULL,
  backup_codes text NOT NULL,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  verified boolean NOT NULL DEFAULT true,
  failed_verification_count integer NOT NULL DEFAULT 0,
  locked_until timestamptz
);
CREATE INDEX IF NOT EXISTS two_factor_user_id_idx ON two_factor(user_id);

CREATE TABLE IF NOT EXISTS admin_invite (
  id text PRIMARY KEY,
  token_hash text NOT NULL UNIQUE,
  email text NOT NULL,
  name text,
  role text NOT NULL DEFAULT 'editor',
  note text,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  consumed_ip text,
  consumed_user_agent text,
  revoked_at timestamptz
);
CREATE INDEX IF NOT EXISTS admin_invite_email_idx ON admin_invite(email);
CREATE INDEX IF NOT EXISTS admin_invite_expires_idx ON admin_invite(expires_at);
