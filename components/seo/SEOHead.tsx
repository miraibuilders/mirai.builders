'use client';

import React from 'react';
import { baseMetadata, jsonLdOrganization, jsonLdWebSite } from '@/lib/config/seo';
import { SITE_CONFIG } from '@/lib/config/site';

export function SEOHead({ title, description, path, locale = 'ja' }: { title?: string; description?: string; path: string; locale?: string }) {
  const fullUrl = `${SITE_CONFIG.url}${path}`;
  const pageTitle = title ? `${title} | MIRAI Lab` : SITE_CONFIG.title;

  return (
    <>
      <title>{pageTitle}</title>
      {description && <meta name="description" content={description} />}
      <meta name="keywords" content={SITE_CONFIG.keywords.join(', ')} />
      <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
      <meta name="language" content={locale === 'ja' ? 'Japanese' : 'English'} />
      <meta name="geo.country" content="JP" />
      <meta name="geo.placename" content="Tokyo" />
      <meta name="geo.position" content="35.6762;139.6503" />
      <meta httpEquiv="content-language" content={locale === 'ja' ? 'ja-JP' : 'en-US'} />
      {/* Bing Site Verification */}
      <meta name="msvalidate.01" content="AB9F287D18B39424B8FB1F9D7A80E5C6" />
      <link rel="canonical" href={fullUrl} />
      <link rel="alternate" href={fullUrl} hrefLang="ja-JP" />
      <link rel="alternate" href={fullUrl} hrefLang="en-US" />
      <link rel="sitemap" href={`${SITE_CONFIG.url}/sitemap.xml`} />
      <link rel="manifest" href="/manifest.json" />
      <link rel="icon" href="/icon.svg" />

      {/* Open Graph */}
      <meta property="og:type" content="website" />
      <meta property="og:locale" content={locale === 'ja' ? 'ja_JP' : 'en_US'} />
      <meta property="og:locale:alternate" content="en_US" />
      <meta property="og:locale:alternate" content="ja_JP" />
      <meta property="og:url" content={fullUrl} />
      <meta property="og:site_name" content="MIRAI Lab" />
      <meta property="og:title" content={pageTitle} />
      {description && <meta property="og:description" content={description} />}
      <meta property="og:image" content={`${SITE_CONFIG.url}/api/og?title=${encodeURIComponent(title || SITE_CONFIG.title)}`} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:type" content="image/png" />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content="@mirailab" />
      <meta name="twitter:title" content={pageTitle} />
      {description && <meta name="twitter:description" content={description} />}
      <meta name="twitter:image" content={`${SITE_CONFIG.url}/api/og?title=${encodeURIComponent(title || SITE_CONFIG.title)}`} />

      {/* JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdOrganization) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdWebSite) }}
      />
    </>
  );
}

export default SEOHead;
