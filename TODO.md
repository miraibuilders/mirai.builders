# MIRAI Lab Lead Bot — Production TODO

This file tracks the current status and remaining items for the Lead Bot system.

## ✅ COMPLETED

### Database
- [x] Neon PostgreSQL provisioned (Singapore region: ap-southeast-1)
- [x] DATABASE_URL configured in Vercel and GitHub Actions secrets
- [x] `DATABASE_URL=postgresql://neondb_owner:npg_eXmvJtDc86iE@ep-aged-fire-binkbjgr-pooler.c-5.ap-southeast-1.aws.neon.tech/neondb?channel_binding=require&sslmode=require`

### Frontend (Vercel)
- [x] Vercel project connected to GitHub repo
- [x] Domain: `https://mirai.builders`
- [x] All 16 public routes returning 200
- [x] Admin dashboard at `/admin/leadbot`
- [x] Login at `/login`
- [x] Contact form at `/contact`
- [x] Route redirects: `/leads` → `/admin/leads`, `/leadbot` → `/admin/leadbot`, etc.
- [x] Vercel Analytics (`@vercel/analytics`) added to `app/layout.tsx`
- [x] All env vars configured in Vercel dashboard

### GitHub Actions Worker
- [x] Workflow file at `.github/workflows/worker.yml`
- [x] All secrets added to GitHub Actions
- [x] `workflow_dispatch` trigger enabled for manual runs
- [ ] Worker run manually to initialize database (run from Actions tab)

### Email (Gmail SMTP)
- [x] Gmail App Password: `yrnw kzpv dhub lnlm` (miraibuildersjp@gmail.com)
- [x] SMTP_URL configured in Vercel and GitHub Secrets
- [x] IMAP_URL configured
- [x] CONTACT_TO: `contact@mirai.builders`
- [x] CONTACT_FROM: `Mirai Builders <contact@mirai.builders>`
- [x] CONTACT_PRIVACY: `privacy@mirai.builders`

### SEO
- [x] Sitemap at `/sitemap.xml`
- [x] Robots.txt at `/robots.txt`
- [x] Bing verification at `/BingSiteAuth.xml`
- [x] JSON-LD structured data on all pages
- [x] Vercel Analytics component added

---

## ⏳ IN PROGRESS

### Database Initialization
- [ ] Run GitHub Actions worker to initialize Neon DB tables
- [ ] Verify all 25+ `lb_*` tables created
- [ ] Verify country profiles (JP, DE, US) created
- [ ] Verify source definitions (NTA, gBizINFO, MHLW, Overture, OSM, CSV) created

---

## ❌ PENDING (Before Live Email)

### Sender Identity (Japanese Law - 特定電子メール法)
- [ ] Set legal name/trade name via `/admin/leadbot/settings`
- [ ] Set postal address via `/admin/leadbot/settings`
- [ ] DB trigger blocks sender status=`active` without these

### Legal Review
- [ ] Record `legal_review` in `lb_country_profiles` for JP
- [ ] Email blocked until legal_review is filled

### Source Credentials (for live data discovery)
- [ ] NTA App ID
- [ ] gBizINFO API token
- [ ] Brave Search API key (optional)

---

## 📋 Deploy When Ready

```bash
# 1. Push to GitHub (Vercel auto-deploys)
git push origin main

# 2. Run worker manually via GitHub Actions
# 3. Set sender identity via /admin/leadbot/settings
# 4. Record legal_review in DB
# 5. Enable sources one at a time
# 6. Flip EMAIL_TRANSPORT="smtp" + LEADBOT_ALLOW_LIVE_SEND="1" for live email
```

---

## 🔗 Quick Links

- **Site:** https://mirai.builders
- **Admin:** https://mirai.builders/admin/leadbot
- **Login:** https://mirai.builders/login
- **Contact:** https://mirai.builders/contact
- **GitHub Repo:** https://github.com/miraibuilders/mirai.builders
- **GitHub Actions:** https://github.com/miraibuilders/mirai.builders/actions
- **Neon Dashboard:** https://console.neon.tech

---

## Current Testing Phase Status

- Auto email: **PAUSED** (`EMAIL_TRANSPORT=dry_run`, `LEADBOT_ALLOW_LIVE_SEND=0`)
- Fixture mode: **ON** (`LEADBOT_FIXTURE_MODE=1`)
- Contact form: **Working** (sends via Gmail SMTP)
- All 16 routes: **Returning 200**
- Route redirects: **Working** (`/leads` → `/admin/leads`, etc.)