# MIRAI Lab — Founder Pitch Report (System / SEO / Growth)

## What this system now delivers
MIRAI Lab’s site is now a production-oriented acquisition platform for Japanese SMB/B2B leads:

1. **Trust-first conversion site**
   - Clear services (legacy migration, security/passive check, AI/web systems), proof, team, contact flow.
   - Free health-check CTA routes users to hero check flow.

2. **Secure internal admin**
   - IP allowlist gate (env + DB) for admin/login/auth.
   - Invite-link/QR onboarding (single-use, expiring) that authorizes device IP and provisions account.
   - Mandatory TOTP 2FA for admin/editor/viewer.
   - Audit logging for invites/allowlist actions.

3. **SEO + AI-discovery foundation**
   - Per-page canonical/OG/Twitter metadata.
   - Structured data (Organization/WebSite).
   - Dynamic sitemap + robots + llms.txt.
   - IndexNow/sitemap ping scripts and SEO audit script.

4. **LeadBot operations base**
   - Passive-scan, review, DNC, campaign, and audit model already in product (human approval before sends).

## Measured quality (local production build)
Lighthouse (local production build, 2026-12-15):
- Mobile: Performance **98 best observed**, Accessibility **100**, Best Practices **100**, SEO **100**.
- Desktop: Performance **100**, Accessibility **100**, Best Practices **100**, SEO **100**.
- FAQ JSON-LD, canonical/OG/Twitter metadata, sitemap, robots, and llms.txt are present; `npm run seo:audit` passes all public pages.

Interpretation: discoverability/accessibility/trust signals are strong. Mobile performance is close to ceiling but remains host-load sensitive; production CDN/caching and real-device CWV should decide whether further hydration tradeoffs are justified.

## Why this matters for growth
- Better indexability/crawl clarity => more qualified organic impressions.
- Better metadata/OG/structured data => stronger SERP and AI answer citation readiness.
- Trust surfaces (clear services, policy, bot transparency, security controls) => higher SMB conversion confidence.
- Operational security (2FA/IP/invite) reduces admin compromise risk.

## 30-day rollout plan
Week 1:
- Deploy prod env vars, run migration, seed admin, configure SMTP/allowlist.
- Verify GSC/Bing/IndexNow, submit sitemap, run SEO ping.
- Set GA4 + conversion events.

Week 2:
- Publish 2 JP case-study pages/posts (real outcomes).
- Add FAQ schema blocks on services.
- Collect first 3 Google reviews from past clients.

Week 3:
- Launch partner outreach (accountants/IT resellers/local SMB groups).
- Publish 2 technical SEO/security articles for SMB pain points.

Week 4:
- Review Search Console queries, improve titles/CTR, add internal links.
- Run Lighthouse/CWV pass and optimize LCP.

## Sales pitch (short)
“**MIRAI Lab** helps Japanese SMBs modernize legacy systems and secure websites without downtime. We start with a free passive health check, then deliver fixed-scope fixes: migration, security hardening, and practical AI/web automation — with Japanese-first communication and production-grade engineering.”
