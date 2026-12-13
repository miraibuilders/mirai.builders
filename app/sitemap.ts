import { MetadataRoute } from 'next';
import { db } from '@/db';
import { lbProspects } from '@/db/schema/leadbot';
import { eq } from 'drizzle-orm';

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://mirailab.jp';

const STATIC_ROUTES = [
  { url: '/', lastModified: new Date(), changeFrequency: 'daily' as const, priority: 1.0 },
  { url: '/about', lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.8 },
  { url: '/services', lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.9 },
  { url: '/work', lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.8 },
  { url: '/blog', lastModified: new Date(), changeFrequency: 'weekly' as const, priority: 0.7 },
  { url: '/contact', lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.8 },
  { url: '/privacy', lastModified: new Date(), changeFrequency: 'yearly' as const, priority: 0.5 },
  { url: '/terms', lastModified: new Date(), changeFrequency: 'yearly' as const, priority: 0.5 },
  { url: '/privacy/leadbot', lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.6 },
  { url: '/bot', lastModified: new Date(), changeFrequency: 'monthly' as const, priority: 0.6 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Fetch confirmed prospects from DB for sitemap inclusion
  let dynamicRoutes: MetadataRoute.Sitemap = [];
  try {
    const prospects = await db
      .select({ id: lbProspects.id, name: lbProspects.name, lastSeenAt: lbProspects.lastSeenAt })
      .from(lbProspects)
      .where(eq(lbProspects.status, 'confirmed'))
      .limit(5000);

    dynamicRoutes = prospects.map((p: any) => ({
      url: `/leadbot/prospects/${p.id}`,
      lastModified: p.lastSeenAt ?? new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.4,
    }));
  } catch {
    // DB may not be available at build time; static routes only
  }

  return [...STATIC_ROUTES, ...dynamicRoutes];
}
