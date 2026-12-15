# MIRAI Lab Research Proposals (2026-12-15)

## Research inputs
- Google Search SEO starter guide: https://developers.google.com/search/docs/fundamentals/seo-starter-guide?rd=1&visit_id=639323397220903762-31195836
- MDN web performance best practices: https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Performance/Best_practices
- Bing Webmaster site verification: https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b?action=learn&source=helpdocvnext&type=verificationtrouble
- Google Core Web Vitals guidance: https://web.dev/articles/top-cwv
- web.dev Baseline 2026: https://web.dev/baseline/2026

## Proposal 1: Lock in technical SEO baseline
- Keep one canonical URL per indexable page and consistent title/description/OG/Twitter metadata.
- Keep `/robots.txt`, `/sitemap.xml`, `/llms.txt`, and FAQ JSON-LD in the server-rendered HTML.
- Re-run `BASE_URL=http://localhost:3101 npm run seo:audit` after every public-page change.
- After production deploy, verify Google Search Console (domain property) and Bing Webmaster Tools, submit the sitemap, and configure IndexNow.
- Owner: engineering for code; marketing/ops for GSC, Bing, and IndexNow verification.

## Proposal 2: Use real-user CWV before further lab-score tradeoffs
- Lab Lighthouse mobile performance is close to ceiling but sensitive to host CPU contention and simulated throttling.
- Instrument production CWV (LCP, INP, CLS) before removing visible content or interaction to chase a perfect lab score.
- Keep the current CSS hero fallback, lazy below-fold modules, lazy visual footer, and deferred GPU probe.
- Next lab target: reduce initial layout/style and shared React chunk evaluation without delaying usable health-check form interaction.
- Acceptance: desktop 99–100 and mobile 90+ on a quiet host, with production CWV passing Google thresholds.

## Proposal 3: Publish entity clarity for AI answer engines
- Keep Organization/WebSite schema factual: name, URL, description, service areas, and contact route only.
- Keep `/llms.txt` short and synchronized with sitemap/public routes.
- Publish case studies in a consistent format: problem, constraints, scope, stack, outcome, and customer-approved proof.
- Avoid hidden text, doorway pages, fabricated awards, and fake reviews.

## Proposal 4: Local trust and citation building
- Create/verify Google Business Profile, Bing Places, and Apple Business Connect with identical NAP data.
- Add LinkedIn, X, LINE, and Wantedly profiles as secondary citations.
- Request honest Google reviews from delivered clients and collect written testimonials with permission.
- Add approved testimonials to `/work` and `/services`; never publish unverifiable claims.

## Proposal 5: Content and conversion cadence
- Weekly: one practical Japanese article for SMB website security, legacy migration, or AI/web automation.
- Weekly: one case-study or teardown with a clear free-health-check CTA.
- Monthly: refresh top service pages with new FAQ answers, internal links, and proof.
- Track Search Console queries/pages, Bing impressions, health-check submissions, contact conversions, and CWV.

## Rollout order
1. Deploy production env, migrations, seeded admins, SMTP policy, and allowlist.
2. Verify GSC/Bing, submit sitemap, configure IndexNow, and run `npm run seo:ping`.
3. Turn on production CWV/RUM reporting and confirm real-device thresholds.
4. Execute local listing and citation work.
5. Start weekly content cadence and review KPIs after 30 days.
