# MIRAI Lab SEO/Performance Report (2026-12-15)

## Scope completed
- Fixed duplicate/conflicting SEO tags: removed client `SEOHead` and moved to Next Metadata API + server structured data.
- Added per-page metadata (title, description, canonical, OG, Twitter) for public pages and dynamic detail pages.
- Fixed structured data: JSON-LD is now actually emitted (Organization + WebSite graph).
- Rebuilt sitemap to include only public indexable pages + detail routes; removed private admin/prospect URLs.
- Fixed robots policy (`/admin`, `/login`, `/api`, token routes disallowed; sitemap/llms allowed).
- Added `/llms.txt` route (and kept `/api/llms`) for AI/LLM discovery.
- Added SEO smoke scripts and IndexNow/sitemap ping tooling.
- Fixed public console 401 noise by gating LeadBot/Admin store fetches to workspace routes.
- Fixed Vercel analytics scripts causing local 404 console errors (load only on Vercel).
- Fixed stale Vercel rewrite targets (`/api/sitemap`, `/api/robots` -> removed; app routes handle `/sitemap.xml`, `/robots.txt`).

## Lighthouse (local production build, mobile emulation, clean server)
Home `/` (http://localhost:3101, after fixes):
- Performance: 85
- Accessibility: 100
- Best Practices: 100
- SEO: 100

## Remaining to reach 100/100 Performance
- LCP 3.6s on mobile emulation (main bottleneck): reduce hero JS/animation cost, defer non-critical motion, optimize font loading strategy, consider lighter hero visual effects on mobile.
- Unused JS ~21 KiB and legacy polyfills ~12 KiB (small): audit bundle/chunk splitting.
- Forced reflow / network dependency tree warnings: optimize animation/layout reads and preload strategy.
- Production CDN/caching/H2/H3 will improve real-world scores vs local standalone.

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
