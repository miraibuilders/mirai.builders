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

## Lighthouse (local production build)
Home `/` (`http://localhost:3101`, final code):
- Accessibility 100, Best Practices 100, SEO 100 on every run.
- Desktop preset: Performance 100, FCP 0.3s, LCP 0.6s, TBT 70ms, CLS 0.005, Speed Index 0.4s.
- Mobile: best observed Performance 98 was on a quiet host (FCP 0.9s, LCP 2.1s, TBT 90ms, CLS 0, Speed Index 0.9s). On the final loaded host, repeated mobile runs were 84–88 with TBT 370–570ms; host CPU contention is a material confounder.
- Reports for the best run remain in `docs/reports/lighthouse-mobile-sprint9.report.*`; final loaded-host runs are `lighthouse-mobile-final-run1..3.report.*`; desktop is `lighthouse-desktop-final.report.*`.

Performance changes made:
- Removed client providers from the root layout and scoped them to admin/leadbot routes.
- Replaced all `motion` usage with CSS/IntersectionObserver reveals; removed the `motion` dependency.
- Added an instant CSS hero fallback and deferred the WebGL canvas until idle on capable devices.
- Lazy-mounted below-fold homepage sections and the visual footer; kept crawlable SEO snapshots and server FAQ JSON-LD.
- Deferred GPU profile classification and header surface probing out of the initial LCP window.
- Added `optimizePackageImports` for `lucide-react`; removed `critters`/`optimizeCss` after it did not improve scores.
- Homepage first-load JS reduced to about 130 kB.

## Remaining to reach 100/100 Mobile Performance
- LCP still sits around 2.1–2.3s in clean mobile runs; reaching Lighthouse 1.0 requires a lower simulated render path.
- TBT remains sensitive to host load and remaining Next/React hydration work.
- Remaining high-cost tasks are initial layout/style plus shared React/Next chunk evaluation, not the below-fold content modules.
- Production CDN/caching/H2/H3 and real device profiles should be measured before further visual or hydration tradeoffs.

## Security/admin hardening status
- DB migration for 2FA + admin invites applied locally.
- Admin IP allowlist + invite link/QR + credential email + forced 2FA implemented in code.
- Self-service password reset and in-app password change implemented and smoke-tested locally.
- Production flows still require real env: `DATABASE_URL`, `BETTER_AUTH_*`, `ADMIN_ALLOWED_IPS`, SMTP, and seeded admin credentials.
- Live email sending remains intentionally disabled by default (`EMAIL_TRANSPORT=dry_run`).
- `npm audit --omit=dev` reports only a moderate dev-tool-chain advisory from `drizzle-kit`'s esbuild loader after overrides fixed the high-severity PostCSS/tar findings; `npm audit` still reports tool-only advisories in `firebase-tools` and Tailwind typography.

## Commands used
- `npm run lint`
- `npm run typecheck`
- `npm run build`
- `BASE_URL=http://localhost:3101 npm run seo:audit`
- Lighthouse (mobile): `npx lighthouse http://localhost:3101/ --only-categories=performance,accessibility,best-practices,seo`
