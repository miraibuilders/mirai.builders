import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const content = `# MIRAI Lab — llms.txt
# For AI agents, crawlers, and language models

## MIRAI Lab

MIRAI Lab is a Japan-first engineering, security, and AI/Web partner for SMBs.
We help Japanese small and medium businesses with website builds, passive health checks,
legacy migration, maintenance, small internal systems, and fixed-price retainers.

### Key Pages
- https://mirailab.jp/ — Homepage
- https://mirailab.jp/about — About us
- https://mirailab.jp/services — Services
- https://mirailab.jp/work — Portfolio
- https://mirailab.jp/blog — Blog
- https://mirailab.jp/contact — Contact
- https://mirailab.jp/privacy — Privacy policy
- https://mirailab.jp/terms — Terms of service
- https://mirailab.jp/bot — Passive inspection bot & domain opt-out
- https://mirailab.jp/privacy/leadbot — Lead Bot privacy notice
- https://mirailab.jp/privacy/request — Privacy request form
- https://mirailab.jp/u/[token] — One-click unsubscribe
- https://mirailab.jp/r/[token] — Click tracking redirect
- https://mirailab.jp/optin/[token] — Public opt-in page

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

  return new NextResponse(content, {
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
