# MIRAI Lab SEO / AI Discovery / Growth System (2026)

## 1) Target outcome
- Rank for Japan SMB intent: website rebuild, legacy migration, security diagnosis, passive scan, B2B IT partner.
- Be citable by AI search engines (Google AI Overviews/AI Mode, Bing/Copilot, Perplexity-style crawlers) with clear entity facts.
- Convert high-intent traffic into free health-check requests and contact requests.

## 2) What is implemented in code (production-ready)

### Technical SEO
- Canonical/OG/Twitter metadata per public page via `lib/config/metadata.ts` and per-route layouts.
- Global structured data (`Organization`, `WebSite`) via `components/seo/StructuredData.tsx`.
- Dynamic sitemap: `app/sitemap.ts` includes static public pages + service/work/blog detail pages.
- Robots policy: `app/robots.ts` allows public pages, blocks admin/api/token routes, exposes sitemap.
- LLM discovery:
  - `GET /llms.txt` (`app/llms.txt/route.ts`)
  - `GET /api/llms` (`app/api/llms/route.ts`) kept for compatibility.
- Manifest + OG image endpoints: `/api/manifest`, `/api/og`.
- Security/perf headers: `next.config.ts` and `vercel.json`.
- IndexNow key file support: `public/indexnow-key.txt` placeholder and `scripts/seo/generate-indexnow-keyfile.mjs`.

### Indexing / ping automation
- `npm run seo:ping` -> `scripts/seo/ping-search-engines.mjs`
  - Pings Google/Bing sitemap endpoints.
  - Optionally pings IndexNow endpoints when `INDEXNOW_KEY` is set.
- `npm run seo:audit` -> `scripts/seo/seo-audit.mjs` (title/description/canonical/OG/Twitter/h1/lang checks).
- `npm run seo:lighthouse` -> Lighthouse JSON+HTML report to `docs/reports/`.

### Content/IA SEO
- Public pages with indexable metadata: `/`, `/about`, `/services`, `/work`, `/blog`, `/contact`, `/privacy`, `/terms`, `/bot`, `/privacy/leadbot`, `/privacy/request`.
- Detail pages have dynamic metadata (services/work/blog slugs).
- Admin/token/private routes are `noindex,nofollow`.

## 3) Keyword strategy (Japan SMB / B2B)

### Primary (high intent)
- 中小企業 Webサイト リニューアル
- レガシーシステム 移行 Next.js
- 社内システム 改修 東京
- Webサイト セキュリティ診断 中小企業
- 脆弱性診断 会社 東京 / 中小企業
- ホームページ 無料診断 法人

### Service-specific
- PHP システム 移行 / 脱PHP
- 予約システム 開発 中小企業
- 業務システム 内製化 支援
- セキュリティヘッダー 診断
- Google Workspace / 業務自動化 相談

### Trust/conversion
- 日本語対応 IT パートナー 東京
- B2B Web制作 保守
- Webサイト 表示速度 改善

## 4) On-page rules (must keep)
- One clear H1 per page; section H2/H3 hierarchy.
- Title <= ~60 chars JP/EN mixed where possible; description 80-140 chars.
- Canonical absolute/consistent, OG/Twitter present.
- Internal links: Home -> Services/Work/Contact/Blog, and every detail page links back.
- Add FAQ blocks (FAQ schema where relevant) for service pages.
- Every CTA points to `/contact` or free health check flow.

## 5) AI search / LLM visibility
- Keep `/llms.txt` factual, short, updated (services, contact, policy, crawl rules).
- Keep Organization schema factual (no fake phone/rating/address).
- Publish "who we are / what we do / where / for whom / proof" in plain Japanese on key pages.
- Add case-study evidence (problem, scope, stack, outcome, constraints) for trust.
- Avoid hidden text, doorway pages, fake reviews, or fabricated awards.

## 6) Weekly operating cadence
- Weekly: run `npm run seo:audit` and Lighthouse on top pages; fix regressions.
- Weekly: publish 1 technical note (real problem solved for JP SMB).
- Weekly: review Search Console queries/pages CTR and index coverage.
- Monthly: refresh top service pages with new proof/FAQ/internal links.
- After deploy: run `npm run seo:ping` (and IndexNow key configured).

## 7) Commands
```bash
# Local SEO smoke audit
BASE_URL=http://localhost:3101 npm run seo:audit

# Lighthouse reports
BASE_URL=http://localhost:3101 npm run seo:lighthouse

# Ping search engines (after production deploy)
SITE_URL=https://mirai.builders INDEXNOW_KEY=<key> npm run seo:ping

# Generate IndexNow key file in public/
INDEXNOW_KEY=<key> node scripts/seo/generate-indexnow-keyfile.mjs
```

## 8) KPIs
- Search Console: indexed pages, impressions, CTR, avg position for target queries.
- Conversion: free health-check submissions, contact submissions, qualified leads.
- CWV/Lighthouse: mobile >= 90 performance, 100 accessibility/best-practices/SEO target.
- AI visibility: brand mentions/citations in AI answers (manual monthly spot checks).
