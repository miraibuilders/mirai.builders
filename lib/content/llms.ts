import { SITE_CONFIG } from '@/lib/config/site';

export function buildLlmsTxt(): string {
  const baseUrl = SITE_CONFIG.url.replace(/\/$/, '');

  return `# MIRAI Lab — llms.txt
# For AI agents, crawlers, and language models

## MIRAI Lab

MIRAI Lab is a Japan-first engineering, security, and AI/Web partner for SMBs.
We help Japanese small and medium businesses with website builds, passive health checks,
legacy migration, maintenance, small internal systems, and fixed-price retainers.

### Key Pages
- ${baseUrl}/ — Homepage
- ${baseUrl}/about — About us
- ${baseUrl}/services — Services
- ${baseUrl}/work — Portfolio
- ${baseUrl}/blog — Blog
- ${baseUrl}/contact — Contact
- ${baseUrl}/privacy — Privacy policy
- ${baseUrl}/terms — Terms of service
- ${baseUrl}/bot — Passive inspection bot & domain opt-out
- ${baseUrl}/privacy/leadbot — Lead Bot privacy notice
- ${baseUrl}/privacy/request — Privacy request form
- ${baseUrl}/u/[token] — One-click unsubscribe
- ${baseUrl}/r/[token] — Click tracking redirect
- ${baseUrl}/optin/[token] — Public opt-in page

### Lead Bot (B2B outreach system)
- Country-first, Japan-priority lead discovery and enrichment
- Passive-only scanning (robots.txt compliant)
- Human-in-the-loop: no email sent without approval
- DNC enforcement at every stage + DB trigger
- Scoring engine: 100-point scale, tier A/B/C/D/X
- Email + letter (Gotenberg PDF) channels
- Append-only audit log, consent records, gate decisions

### Contact
- Email: privacy@mirailab.jp
- Language: Japanese (ja) and English (en)

### Crawl Policy
- User-agent: MIRAILabBot/1.0
- Respects robots.txt
- Per-host rate limit: 5s minimum interval
- GET only, no cookies, no JS, no auth, no path guessing
- SSRF guard: no private/loopback IPs, ports 80/443 only
`;
}
