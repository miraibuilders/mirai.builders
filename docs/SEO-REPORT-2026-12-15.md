# MIRAI Lab SEO/Performance Report (2026-12-15)

## Scope completed
- Fixed duplicate/conflicting SEO tags: removed client `SEOHead` and moved to Next Metadata API + server structured data.
- Added per-page metadata (title, description, canonical, OG, Twitter) for public pages and dynamic detail pages.
- Fixed structured data: JSON-LD is now actually emitted (Organization + WebSite graph).
- Rebuilt sitemap to include only public indexable pages + detail routes; removed private admin/prospect URLs.
- Fixed robots policy (`/admin`, `/login`, `/api`, token routes disallowed; sitemap/llms allowed).
- Added `/llms.txt` route (and kept `/api/llms`) for AI/LLM discovery.
- Added SEO smoke scripts and IndexNow/sitemap ping tooling.
- Added authenticated `/api/cron/seo-ping` endpoint and daily Vercel Cron schedule (unauthorized request returns 401).
- Fixed public console 401 noise by gating LeadBot/Admin store fetches to workspace routes.
- Fixed Vercel analytics scripts causing local 404 console errors (load only on Vercel).
- Fixed stale Vercel rewrite targets (`/api/sitemap`, `/api/robots` -> removed; app routes handle `/sitemap.xml`, `/robots.txt`).

## Lighthouse (local production build, clean server)
Home `/` (http://localhost:3101, after performance pass):
- Mobile emulation: Performance 83–89 across repeated runs (last 88), Accessibility 100, Best Practices 100, SEO 100.
- Desktop preset: Performance 100, Accessibility 100, Best Practices 100, SEO 100.
- Mobile metrics (last run): FCP 1.2s, LCP 3.1s, TBT 290ms, CLS 0, Speed Index 1.6s.

Performance changes made:
- Removed motion-gated initial paint from hero headline/body and cipher text on first load.
- Lazy-loaded the dawn canvas and below-the-fold sections.
- Replaced route transition and scroll rail motion primitives with CSS animations.
- Deferred the command palette until opened.
- Homepage first-load JS reduced to ~209 kB (from ~226 kB before the SEO/performance pass).

## Remaining to reach 100/100 Mobile Performance
- LCP 3.1s and TBT 290ms are still above the 100-score thresholds under simulated mobile throttling.
- Unused JS ~21 KiB and legacy polyfills ~11 KiB remain.
- Production CDN/caching/H2/H3 and real device profiles should be measured before further destructive visual tradeoffs.
- Keep desktop 100 base; optimize hero hydration and shared motion chunks if mobile 100 becomes mandatory.

## Security/admin hardening status
- DB migration for 2FA + admin invites applied locally.
- Admin IP allowlist + invite link/QR + credential email + forced 2FA implemented in code.
- Production flows still require real env: `DATABASE_URL`, `BETTER_AUTH_*`, `ADMIN_ALLOWED_IPS`, SMTP, `ADMIN_PASSWORD`.
- Live email sending remains intentionally disabled by default (`EMAIL_TRANSPORT=dry_run`).

## Commands used
- `npm run lint`
- `npm run typecheck`
- `npm run build`
- `BASE_URL=http://localhost:3101 npm run seo:audit`
- Lighthouse (mobile): `npx lighthouse http://localhost:3101/ --only-categories=performance,accessibility,best-practices,seo`
