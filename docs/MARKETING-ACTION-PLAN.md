# MIRAI Lab Marketing Launch Action Plan (for Marketing Team)

## Priority 0 (this week): trust + discoverability
- [ ] Create/verify Google Business Profile (exact legal name, address, phone, hours, website, service areas).
- [ ] Verify site in Google Search Console (Domain property preferred). Submit `https://mirai.builders/sitemap.xml`.
- [ ] Verify Bing Webmaster Tools. Submit sitemap. Enable IndexNow.
- [ ] Set `NEXT_PUBLIC_APP_URL=https://mirai.builders` and `INDEXNOW_KEY` in production env.
- [ ] Generate and deploy IndexNow key file: `INDEXNOW_KEY=<key> node scripts/seo/generate-indexnow-keyfile.mjs`.
- [ ] Run post-deploy ping: `SITE_URL=https://mirai.builders INDEXNOW_KEY=<key> npm run seo:ping`.

## Priority 1: business listings / citations (Japan + global)
- [ ] Google Business Profile (primary)
- [ ] Bing Places
- [ ] Apple Business Connect
- [ ] LINE Official Account (Japan)
- [ ] LinkedIn Company Page
- [ ] X (Twitter) business profile
- [ ] Facebook Page
- [ ] Instagram business profile
- [ ] YouTube channel (case-study shorts / explainers)
- [ ] Wantedly / PR Times / note.com (JP credibility/content)

Use identical NAP (Name, Address, Phone) and same logo/description everywhere.

## Priority 2: reviews / reputation
- [ ] Create Google review link and QR for past clients.
- [ ] Ask past clients (after successful delivery) for honest Google reviews.
- [ ] Collect 3-5 written testimonials with permission (company type, problem, outcome).
- [ ] Add testimonials/case quotes to `/work` and `/services`.
- [ ] Optional: Clutch/GoodFirms/Sortlist profiles (B2B trust); only publish real reviews.

## Priority 3: social/content engine
- [ ] Publish 1 case-study post/week (before/after, constraints, measurable result).
- [ ] Publish 1 practical security tip/week for JP SMB (no fear-mongering).
- [ ] Publish 1 "legacy migration lesson" post/week.
- [ ] Repurpose each post: blog -> LinkedIn -> X -> LINE -> newsletter.
- [ ] Add clear CTA on every post: free health check / contact.

## Priority 4: partner channels
- [ ] Partner with accountants, legal offices, IT resellers, local chambers.
- [ ] Offer free passive health-check workshops for SMB groups.
- [ ] Create one-page JP PDF service sheet and outreach template (approved by legal).

## Tracking / reporting
- [ ] GA4 + Search Console + Bing Webmaster dashboards.
- [ ] Weekly KPI report: impressions, CTR, top queries, leads, conversion rate.
- [ ] Monthly report: rankings for target keywords, content published, reviews gained.

## Assets marketing needs from product/engineering
- Brand kit (logo, favicon, colors, JP/EN boilerplate)
- Service one-pager PDF (JP)
- Case-study template
- Screenshot pack / OG images
- Verified contact email and business address
- Health-check sample report
