# MIRAI Lab Lead Bot — Production TODO

This file tracks what is missing before the Lead Bot system is production-ready.
Testing phase is active: auto email sending is paused (`EMAIL_TRANSPORT=dry_run`,
`LEADBOT_ALLOW_LIVE_SEND=0`, `LEADBOT_FIXTURE_MODE=1`).

## Blockers (must resolve before live email / live data)

### 1. Database (PostgreSQL — Japan region)
- [ ] Provision PostgreSQL database in a Japan region (spec A7)
- [ ] Create database user and password
- [ ] Update `DATABASE_URL` in `.env` (replace placeholder with real connection string)
- [ ] Run `npm run db:migrate` against production DB
- [ ] Verify all 25+ `lb_*` tables created with triggers (append-only, consent guard, T3 send guard)

### 2. Sender identity (legal requirement — Japanese law 特定電子メール法)
- [ ] Decide legal name / trade name for sender footer (e.g., "MIRAI Lab 合同会社")
- [ ] Decide postal address for sender footer (required by Japanese law)
- [ ] Set sender identity via `/admin/leadbot/settings` (legal_name + postal_address)
- [ ] DB trigger blocks sender status=`active` without legal_name + postal_address + SPF/DKIM/DMARC

### 3. Legal review (spec §6.1)
- [ ] Record `legal_review` in `lb_country_profiles` for JP (reviewer, date, reference)
- [ ] Email is blocked until `legal_review` is filled (outbound email gated)
- [ ] Counsel review recommended even for JP

### 4. Email transport (Gmail SMTP — testing credentials already configured)
- [ ] Gmail App Password confirmed working for `miraibuildersjp@gmail.com`
- [ ] Verify SMTP_URL and IMAP_URL connect successfully
- [ ] When ready for live email: set `EMAIL_TRANSPORT="smtp"` AND `LEADBOT_ALLOW_LIVE_SEND="1"` (BOTH required)
- [ ] Verify SPF/DKIM/DMARC for the sending domain

### 5. Source credentials (obtain before enabling adapters)
- [ ] NTA App ID — from National Tax Agency Corporate Number Publication Site Web-API
- [ ] gBizINFO API token — from METI gBizINFO API application
- [ ] Brave Search API key — optional, default OFF (W3 domain discovery)
- [ ] Update `.env` with real values before enabling any source adapter

## Non-blocking (recommended before production launch)

### 6. Privacy contact
- [ ] Confirm `privacy@mirai.builders` Google Group forwards to `contact@mirai.builders`
- [ ] Verify `CONTACT_PRIVACY="privacy@mirai.builders"` in `.env`

### 7. SEO / Analytics (optional)
- [ ] Set `NEXT_PUBLIC_GA_MEASUREMENT_ID` if using Google Analytics
- [ ] Set `NEXT_PUBLIC_GTM_ID` if using Google Tag Manager

### 8. Operator questions (spec §11 — proceed with defaults)
- [ ] Q1: Sender legal name/postal address (default: none; activation stays blocked)
- [ ] Q2: Mailbox/provider + sending subdomain (default: dry-run only)
- [ ] Q3: Primary/secondary Japanese regions (default: Greater Tokyo primary; Osaka/Kyoto/Hyogo/Aichi/Fukuoka secondary)
- [ ] Q4: Brave Search budget (default: ¥0, feature off)
- [ ] Q5: Admin role holders + counsel/reviewer for `legal_review` (default: two engineers admin; reviewer unset)
- [ ] Q6: First "other country" profile (default: DE, US, XK present-but-blocked)

## Testing phase notes

- Auto email sending is **paused** (`EMAIL_TRANSPORT=dry_run`, `LEADBOT_ALLOW_LIVE_SEND=0`)
- Fixture mode is **ON** (`LEADBOT_FIXTURE_MODE=1`) — uses sample data, no live sources
- Contact form works and sends email via Gmail SMTP to `contact@mirai.builders`
- All 36 routes return 200 on `http://localhost:3000`
- 28 unit tests pass
- 15-check doctor script available: `npm run leadbot:doctor`

## Deploy when ready

```bash
cp .env.example .env
# Edit .env with DATABASE_URL, sender identity, source credentials
npm install --frozen-lockfile
npm run db:generate
npm run db:migrate
npm run build
PORT=3000 node .next/standalone/server.js
# Worker (separate process):
npx tsx worker/index.ts
```
