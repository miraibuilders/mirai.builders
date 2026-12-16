# MIRAI Lab — Production TODO (source of truth)

Updated: 2026-12-16  
Branch: `main` (local contains unpushed commits; push requires authenticated git shell)

## 0) Push / deploy (blocked in this shell)
- [ ] Push local commits to GitHub: `git push origin main` (current remote: `https://miraibuilders@github.com/miraibuilders/mirai.builders.git`, no credentials in this shell).
- [ ] Confirm Vercel production deploy is green after push.

## 1) Required production secrets / env (DO NOT commit)
Set in Vercel (and/or worker host/GitHub Actions secrets as noted):

### Core
- [ ] `DATABASE_URL` — production Postgres connection string.
- [ ] `NEXT_PUBLIC_APP_URL` / `SITE_URL` — `https://mirai.builders` (used for report links, SEO, cron base).
- [ ] `CRON_SECRET` — strong random secret (used by cron endpoints / GitHub Action).

### Auth / admin
- [ ] `BETTER_AUTH_SECRET` (or existing auth secret used by Better Auth config) — confirm present in prod.
- [ ] `ADMIN_ALLOWED_IPS` — comma-separated public IPs/CIDRs for admin access (fail-closed in prod).
- [ ] Admin user(s) created + 2FA enrolled (use invite flow / security page).

### Email (safe defaults)
- [ ] Keep `EMAIL_TRANSPORT=dry_run` until legal/ops approve real sends.
- [ ] Keep `LEADBOT_ALLOW_LIVE_SEND=0` (hard safety gate).
- [ ] When approved for transactional email only (contact/health-check): set `EMAIL_TRANSPORT=smtp`, `SMTP_URL` (or provider creds), `CONTACT_TO`, `CONTACT_FROM`, `AUTH_FROM`.
- [ ] When approved for LeadBot live sends (separate decision): set `LEADBOT_ALLOW_LIVE_SEND=1` only after checklist below.

### Health-check / SEO / analytics
- [ ] `PAGESPEED_API_KEY` (optional but recommended) — Google PageSpeed Insights API key for reliable Lighthouse/PSI data.
- [ ] `HEALTHCHECK_INTERNAL_NOTIFY_TO` (optional) — internal inbox for completed health-check notifications.
- [ ] `NEXT_PUBLIC_GA_MEASUREMENT_ID` / `NEXT_PUBLIC_GTM_ID` (optional) — only real IDs.
- [ ] `INDEXNOW_KEY` — IndexNow key when submitting to Bing/IndexNow.

### GitHub Actions secrets (for `.github/workflows/health-check-cron.yml`)
- [ ] `APP_URL` = `https://mirai.builders`
- [ ] `CRON_SECRET` = same value as production

## 2) Database migrations / initialization
- [ ] Apply SQL migrations in order on production DB: `db/migrations/001-004` as applicable + `005_health_checks.sql` + `006_contact_requests.sql`.
- [ ] Run LeadBot init after schema exists: `npm run leadbot:init` (or equivalent prod command) and verify no secrets in logs.
- [ ] Confirm `admin_allowlist` has initial trusted IP(s) before relying on IP-only access.
- [ ] Confirm `health_check_requests` and `contact_requests` tables exist and their pages load.

## 3) Health-check (free diagnostics) — make fully live
- [x] Public form + API + DB queue + tokenized report page implemented.
- [x] Passive checks: DNS, TLS cert, availability/latency, security headers, SEO/meta, mobile/viewport/mixed-content, tech signals, robots/sitemap, exposed-path probe (HEAD), security.txt, PSI/Lighthouse.
- [x] SSRF protection (public host only, private IP/DNS/redirect blocking), body size caps, timeouts.
- [x] Admin manual “Analyse / Analyse in detail” uses real scan API (no fake timeout) and does not email customer report.
- [ ] Run real staging smoke test: submit form -> row created -> report token opens -> cron processes queued row -> dry-run email logged / real email delivered (when approved).
- [ ] Decide cron strategy: Vercel cron `*/10 * * * *` may require Pro; if Hobby, rely on GitHub Action cron and/or reduce Vercel schedule.
- [ ] Consider global rate limiting (Redis/DB) for `/api/health-check` (current is in-memory per instance).
- [ ] Confirm report links use production domain (`SITE_URL`/`NEXT_PUBLIC_APP_URL`).

## 4) Lead Bot — safe production readiness (NO live outreach until approved)
- [x] LeadBot admin/API/worker code exists; dry-run defaults in place.
- [x] Safety gates: `EMAIL_TRANSPORT=dry_run`, `LEADBOT_ALLOW_LIVE_SEND=0`, DNC/consent/cooldown/personal-email/country/kill-switch checks.
- [ ] Deploy/run pg-boss worker process on a host with `DATABASE_URL` (not Vercel serverless request path).
- [ ] Verify worker schedules/ticks run (`discover/score/queue/send/retention`) in dry-run mode.
- [ ] Review/approve every source before enabling (`lb_sources.status/evaluation/legalReview`). Keep unapproved sources disabled.
- [ ] Complete JP legal/ops sign-off for outreach templates/cadence/identity before any live send.
- [ ] Configure sender identity (domain, from, reply-to, physical address, unsubscribe) and verify SPF/DKIM/DMARC.
- [ ] Prove end-to-end dry-run on one approved source: discover -> sitecheck -> contacts -> signals -> score -> review -> queued message (no live send).
- [ ] Implement/enable IMAP reply ingestion (`lb.imap` currently stubbed/skipped) before scaling sends.
- [ ] Decide whether to keep Vercel `/api/cron/sitecheck` + `/api/cron/terms-snapshot` heartbeat endpoints or replace with real worker-driven jobs; remove ambiguity.
- [ ] Only after approval: set `EMAIL_TRANSPORT=smtp|ses` + `LEADBOT_ALLOW_LIVE_SEND=1` and run controlled canary.

## 5) Admin / CRM data (remove dummy state)
- [x] Removed seeded demo leads/scans/contact requests/documents/CMS/DNC data from admin local store (fresh empty state).
- [x] Removed Lead Bot demo prospects/sources/campaigns/messages/DNC fixtures; initial state is empty and fail-closed.
- [x] Contact form now persists inquiries to `contact_requests` and admin list reads them from the DB.
- [x] Admin contact promotion creates a local lead and marks the stored request as promoted with `promotedLeadId`.
- [ ] Admin CRM (leads/scans/documents/CMS) is still localStorage-based (not DB-backed). For full production CRM, migrate to DB with APIs + auth + audit.
- [ ] Persist admin health-check scans against a real lead/prospect record (add `leadId/prospectId` linkage or scan history table).

## 6) SEO / trust / ops
- [ ] Google Search Console verify + submit sitemap.
- [ ] Bing Webmaster Tools verify + submit sitemap/IndexNow.
- [ ] Confirm `/robots.txt`, `/sitemap.xml`, `/llms.txt` on production.
- [ ] Set real business/legal fields (address/registration/phone) in document issuer settings before issuing real PDFs.
- [ ] Rotate any previously exposed PAT/token (user action).

## 7) Commands to verify before deploy
- [x] `npm run lint`
- [x] `npx tsc --noEmit`
- [x] `npm test` (11/11 Lead Bot scoring/gate tests pass)
- [x] `npm run build`
- [ ] `npm run seo:audit` against deployed URL
