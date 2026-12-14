import { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/config/site';

const faviconSizes = [16, 32, 48, 64, 96, 180, 192, 512] as const;

const faviconLinks = faviconSizes.flatMap((size) => [
  {
    url: `/favicon-dark-${size}.png`,
    sizes: `${size}x${size}`,
    type: 'image/png',
    media: '(prefers-color-scheme: light)',
  },
  {
    url: `/favicon-light-${size}.png`,
    sizes: `${size}x${size}`,
    type: 'image/png',
    media: '(prefers-color-scheme: dark)',
  },
]);

export const baseMetadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: {
    default: SITE_CONFIG.title,
    template: '%s | MIRAI Lab',
  },
  description: SITE_CONFIG.description,
  keywords: [
    'MIRAI Lab',
    'Japan SMB website',
    'website health check Japan',
    'legacy migration Japan',
    'B2B IT services Japan',
    'passive website scan',
    'Lead Bot Japan',
    '中小企業 Webサイト',
    'Web ヘルスチェック',
    'レガシーマイグレーション',
    'セキュリティ診断',
  ],
  authors: [{ name: 'MIRAI Lab', url: SITE_CONFIG.url }],
  creator: 'MIRAI Lab',
  publisher: 'MIRAI Lab',
  robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
  openGraph: {
    type: 'website',
    locale: 'ja_JP',
    alternateLocale: ['en_US'],
    url: SITE_CONFIG.url,
    siteName: 'MIRAI Lab',
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
    images: [
      {
        url: '/api/og?title=MIRAI%20Lab',
        width: 1200,
        height: 630,
        alt: 'MIRAI Lab',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@mirailab',
    creator: '@mirailab',
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
    images: ['/api/og?title=MIRAI%20Lab'],
  },
  category: 'Technology',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  manifest: '/api/manifest',
  icons: {
    icon: [{ url: '/favicon.ico', sizes: 'any' }, ...faviconLinks],
    shortcut: '/favicon.ico',
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
      {
        url: '/apple-touch-icon-light.png',
        sizes: '180x180',
        type: 'image/png',
        media: '(prefers-color-scheme: dark)',
      },
    ],
  },
};

export function jsonLdOrganization() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_CONFIG.url}#organization`,
    name: 'MIRAI Lab',
    url: SITE_CONFIG.url,
    logo: `${SITE_CONFIG.url}/favicon-dark.png`,
    image: `${SITE_CONFIG.url}/api/og?title=MIRAI%20Lab`,
    description: SITE_CONFIG.description,
    email: 'privacy@mirailab.jp',
    telephone: '+81-3-0000-0000',
    address: {
      '@type': 'PostalAddress',
      streetAddress: '渋谷2-24-12 渋谷スクランブルスクエア 39F',
      addressLocality: '渋谷区',
      addressRegion: '東京都',
      postalCode: '150-0002',
      addressCountry: 'JP',
    },
    sameAs: [],
    foundingDate: '2026',
    legalName: 'MIRAI Lab',
    additionalType: 'IT Services',
  };
}

export function jsonLdWebSite() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_CONFIG.url}#website`,
    url: SITE_CONFIG.url,
    name: 'MIRAI Lab',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_CONFIG.url}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
    inLanguage: 'ja-JP',
  };
}

export function jsonLdBreadcrumb(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
