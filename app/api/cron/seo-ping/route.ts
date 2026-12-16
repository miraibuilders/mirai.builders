import { NextResponse } from 'next/server';
import { requireCronAuth } from '@/lib/cron-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const siteUrl = (process.env.SITE_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://mirai.builders').replace(/\/$/, '');

export async function GET(req: Request) {
  const denied = requireCronAuth(req);
  if (denied) return denied;

  const sitemapUrl = `${siteUrl}/sitemap.xml`;
  const endpoints = [
    `https://www.google.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`,
    `https://www.bing.com/ping?sitemap=${encodeURIComponent(sitemapUrl)}`,
  ];

  const results = await Promise.all(endpoints.map(async (endpoint) => {
    try {
      const res = await fetch(endpoint, { method: 'GET', redirect: 'follow' });
      return { endpoint, ok: res.ok, status: res.status };
    } catch (error) {
      return { endpoint, ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  }));

  return NextResponse.json({ ok: results.every((r) => r.ok), siteUrl, sitemapUrl, results });
}
