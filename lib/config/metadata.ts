import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/config/site';

type PageMetadataOptions = {
  title: string;
  description: string;
  path: string;
  absoluteTitle?: boolean;
  type?: 'website' | 'article';
};

export function createPageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
  type = 'website',
}: PageMetadataOptions): Metadata {
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      type,
      locale: 'ja_JP',
      alternateLocale: ['en_US'],
      url: path,
      siteName: SITE_CONFIG.name,
      title,
      description,
      images: [
        {
          url: `/api/og?title=${encodeURIComponent(title)}`,
          width: 1200,
          height: 630,
          alt: title,
          type: 'image/png',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      site: '@mirailab',
      title,
      description,
      images: [`/api/og?title=${encodeURIComponent(title)}`],
    },
  };
}
