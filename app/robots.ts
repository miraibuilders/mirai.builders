import { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://mirailab.jp';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/about', '/services', '/work', '/blog', '/contact', '/privacy', '/terms', '/bot', '/u', '/r', '/optin'],
      disallow: ['/admin', '/(admin)', '/leadbot', '/dashboard', '/login', '/api'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
