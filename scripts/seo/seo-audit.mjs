#!/usr/bin/env node
/**
 * Lightweight production SEO smoke audit.
 * Checks key URLs, metadata presence, robots/sitemap/llms endpoints.
 *
 * Usage:
 *   BASE_URL=http://localhost:3101 node scripts/seo/seo-audit.mjs
 */

const baseUrl = (process.env.BASE_URL || process.env.SITE_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3101').replace(/\/$/, '');

const pages = ['/', '/about', '/services', '/work', '/blog', '/contact', '/privacy', '/terms', '/bot', '/health-check', '/privacy/leadbot', '/privacy/request'];
const files = ['/robots.txt', '/sitemap.xml', '/llms.txt', '/api/manifest'];

function has(text, pattern) {
  return pattern.test(text);
}

async function checkPage(path) {
  const res = await fetch(baseUrl + path, { redirect: 'follow' });
  const body = await res.text();
  const checks = {
    status: res.status,
    title: has(body, /<title>[^<]+<\/title>/i),
    description: has(body, /<meta[^>]+name="description"[^>]+content="[^"]+"/i),
    canonical: has(body, /<link[^>]+rel="canonical"/i),
    og: has(body, /property="og:title"/i),
    twitter: has(body, /name="twitter:card"/i),
    h1: has(body, /<h1[\s>]/i),
    lang: has(body, /<html[^>]+lang="[^"]+"/i),
  };
  const ok = res.status === 200 && Object.values(checks).every((v) => v === true || typeof v === 'number');
  console.log(`${ok ? 'OK' : 'WARN'} ${path} ${JSON.stringify(checks)}`);
  return ok;
}

async function checkFile(path) {
  const res = await fetch(baseUrl + path, { redirect: 'follow' });
  const body = await res.text();
  const ok = res.status === 200 && body.length > 20;
  console.log(`${ok ? 'OK' : 'WARN'} ${path} status=${res.status} bytes=${body.length}`);
  return ok;
}

async function main() {
  console.log(`[seo-audit] base=${baseUrl}`);
  let ok = true;
  for (const path of files) ok = (await checkFile(path)) && ok;
  for (const path of pages) ok = (await checkPage(path)) && ok;
  if (!ok) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
