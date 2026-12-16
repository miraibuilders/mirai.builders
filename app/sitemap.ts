import type { MetadataRoute } from 'next';
import { SITE_CONFIG } from '@/lib/config/site';
import { SERVICES } from '@/lib/content/services';
import { CASE_STUDIES } from '@/lib/content/work';
import { listArticlesSync } from '@/lib/content/blog';

const SITE_URL = SITE_CONFIG.url.replace(/\/$/, '');

function absolute(path: string): string {
  return `${SITE_URL}${path}`;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absolute('/'), lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: absolute('/about'), lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: absolute('/services'), lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: absolute('/work'), lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: absolute('/blog'), lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: absolute('/contact'), lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: absolute('/privacy'), lastModified: now, changeFrequency: 'yearly', priority: 0.5 },
    { url: absolute('/terms'), lastModified: now, changeFrequency: 'yearly', priority: 0.5 },
    { url: absolute('/privacy/leadbot'), lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: absolute('/privacy/request'), lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: absolute('/bot'), lastModified: now, changeFrequency: 'monthly', priority: 0.6 },
    { url: absolute('/health-check'), lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
  ];

  const serviceRoutes: MetadataRoute.Sitemap = SERVICES.map((service) => ({
    url: absolute(`/services/${service.slug}`),
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  const workRoutes: MetadataRoute.Sitemap = CASE_STUDIES.map((study) => ({
    url: absolute(`/work/${study.slug}`),
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  const articleRoutes: MetadataRoute.Sitemap = listArticlesSync('all').map((article) => ({
    url: absolute(`/blog/${article.slug}`),
    lastModified: new Date(`${article.publishedAt}T00:00:00Z`),
    changeFrequency: 'monthly',
    priority: article.featured ? 0.8 : 0.7,
  }));

  return [...staticRoutes, ...serviceRoutes, ...workRoutes, ...articleRoutes];
}
