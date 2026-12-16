import type { MetadataRoute } from 'next';
import { SITE_CONFIG } from '@/lib/config/site';

const SITE_URL = SITE_CONFIG.url.replace(/\/$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: [
        '/',
        '/about',
        '/services',
        '/work',
        '/blog',
        '/contact',
        '/privacy',
        '/terms',
        '/bot',
        '/health-check',
        '/llms.txt',
        '/api/og',
      ],
      disallow: [
        '/admin',
        '/leadbot',
        '/dashboard',
        '/login',
        '/api',
        '/access/',
        '/u/',
        '/r/',
        '/optin/',
        '/health-check/',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
