#!/usr/bin/env node
/**
 * Pings search engines with the latest sitemap URL.
 * Safe to run manually or from cron/CI after deploy.
 *
 * Usage:
 *   SITE_URL=https://mirai.builders node scripts/seo/ping-search-engines.mjs
 */

const siteUrl = (process.env.SITE_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://mirai.builders').replace(/\/$/, '');
const sitemapUrl = `${siteUrl}/sitemap.xml`;
const indexNowKey = process.env.INDEXNOW_KEY || '';

const endpoints = [
  `https://www.google.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`,
  `https://www.bing.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`,
];

if (indexNowKey) {
  endpoints.push(
    `https://api.indexnow.org/indexnow?url=${encodeURIComponent(siteUrl + '/')}&key=${encodeURIComponent(indexNowKey)}`,
    `https://www.bing.com/indexnow?url=${encodeURIComponent(siteUrl + '/')}&key=${encodeURIComponent(indexNowKey)}`,
    `https://yandex.com/indexnow?url=${encodeURIComponent(siteUrl + '/')}&key=${encodeURIComponent(indexNowKey)}`,
  );
}

async function main() {
  console.log(`[seo] site=${siteUrl}`);
  console.log(`[seo] sitemap=${sitemapUrl}`);
  if (!indexNowKey) console.log('[seo] INDEXNOW_KEY not set; skipping IndexNow key pings');

  let failed = 0;
  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, { method: 'GET', redirect: 'follow' });
      console.log(`${res.ok ? 'OK' : 'WARN'} ${res.status} ${endpoint}`);
      if (!res.ok) failed += 1;
    } catch (error) {
      failed += 1;
      console.log(`ERR ${endpoint}`);
      console.log(`    ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  console.log(`[seo] done (${endpoints.length - failed}/${endpoints.length} ok)`);
  if (failed > 0) process.exitCode = 1;
}

main();
