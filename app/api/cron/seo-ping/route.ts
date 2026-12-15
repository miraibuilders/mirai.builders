import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const siteUrl = (process.env.SITE_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://mirai.builders').replace(/\/$/, '');

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get('authorization');
  if (secret && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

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
