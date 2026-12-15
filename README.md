# MIRAI Lab — Lead Bot

Internal B2B lead discovery, enrichment, scoring, and consent-aware outreach system for MIRAI Lab (Japan-first IT services for SMBs).

## Access

This repository is for insiders only. Do not share credentials, sender identities, legal review records, or DNC lists externally.

## Tech Stack

- Next.js 15 App Router, React 19, Tailwind
- PostgreSQL + Drizzle ORM
- Better Auth (admin / editor / viewer / user)
- pg-boss worker queue (PostgreSQL-backed)

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local with your DATABASE_URL, BETTER_AUTH_SECRET, and Lead Bot settings

# 3. Set up the database
npm run db:generate
npm run db:migrate

# 4. Run the app
npm run dev

# 5. Run the worker (separate terminal)
npm run worker
```

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Yes | Session signing secret |
| `BETTER_AUTH_URL` | Yes | Auth base URL (e.g. http://localhost:3000) |
| `EMAIL_TRANSPORT` | No | `dry_run` (default), `smtp`, or `ses` |
| `LEADBOT_ALLOW_LIVE_SEND` | No | Set `1` to enable live email |
| `NTA_APP_ID` | No | NTA Corporate Number Web-API application ID |
| `GBIZINFO_API_TOKEN` | No | gBizINFO API token |
| `UNSUB_HMAC_SECRET` | Yes | Unsubscribe token signing secret |
| `DNC_HASH_PEPPER` | Yes | DNC hash pepper |

## Project Structure

```
app/              Next.js App Router (public + admin routes)
app/admin/        Internal dashboard (role-restricted)
app/admin/leadbot/ Lead Bot console (discovery, review, sends, settings, campaigns)
app/api/leadbot/  Lead Bot REST API endpoints
components/leadbot/ Lead Bot UI components
db/               Drizzle schema and migrations
db/schema/leadbot.ts  Lead Bot database schema (25+ lb_* tables)
db/migrations/    SQL migrations
worker/           Background job handlers (lb.discover, lb.score, lb.send, etc.)
lib/leadbot/      Pure domain logic (scoring, normalization, i18n, email rendering)
```

## Key Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start Next.js dev server |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript type check |
| `npm run lint` | ESLint |
| `npm run db:generate` | Generate Drizzle migrations |
| `npm run db:migrate` | Apply migrations to database |
| `npm run worker` | Start pg-boss worker |
| `npm run leadbot:doctor` | Run 15-check compliance doctor |

## Security & Compliance

- All admin routes require authentication and role-based access
- IP allowlist for admin routes (`/admin`, `/leadbot`, `/dashboard`)
- DNC (Do Not Contact) enforcement at every send stage + DB trigger (T3)
- Append-only audit log, consent records, and gate decisions
- No live email by default (`EMAIL_TRANSPORT=dry_run`, `LEADBOT_ALLOW_LIVE_SEND=0`)
- Rate-limited public routes (10/min/IP)
- No PII in public URLs

## Data Model

Core tables are prefixed `lb_*`:
- `lb_country_profiles`, `lb_sources`, `lb_prospects`, `lb_scoring_configs`
- `lb_sender_identities`, `lb_sequences`, `lb_templates`, `lb_messages`
- `lb_consent_records`, `lb_dnc_entries`, `lb_enrollments`, `lb_gate_decisions`
- `lb_audit_log`, `lb_privacy_requests`, `lb_website_checks`, `lb_signals`

Two additive columns on existing `leads` table: `prospect_id`, `country_code`.

## Support

Internal only. Contact the MIRAI Lab engineering team for access or issues.

## SEO / Growth / Ops (2026)

- SEO strategy: `docs/SEO-STRATEGY-2026.md`
- Marketing action plan: `docs/MARKETING-ACTION-PLAN.md`
- Pitch/report: `docs/PITCH-REPORT.md`
- Lighthouse/SEO report: `docs/SEO-REPORT-2026-12-15.md`

### Commands
```bash
npm run lint && npm run typecheck && npm run build
BASE_URL=http://localhost:3101 npm run seo:audit
SITE_URL=https://mirai.builders INDEXNOW_KEY=<key> npm run seo:ping
```

### Admin access (production)
- Set `ADMIN_ALLOWED_IPS`, `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD`, `BETTER_AUTH_*`, `DATABASE_URL`, SMTP.
- Run `node scripts/apply-schema.js && npm run auth:seed` for the bootstrap admin, or `npm run auth:seed:accounts` to create `agon@mirai.builders` and `roger@mirai.builders` as admins with generated strong passwords (writes gitignored `accounts.txt`).
- `auth:seed:accounts` is idempotent: existing users are left untouched unless `SEED_RESET_EXISTING=1`; optional `PASSWORD_AGON_MIRAI_BUILDERS` / `PASSWORD_ROGER_MIRAI_BUILDERS` env values can pin generated credentials.
- Sign in from an allowlisted IP and enroll TOTP 2FA at `/admin/security`; change passwords there or use `/forgot-password` for email reset links.
- Use invite links/QR for new trusted devices; live email remains dry-run unless SMTP is configured and approved.
