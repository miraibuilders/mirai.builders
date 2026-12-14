import { NextResponse } from 'next/server';
import { SITE_CONFIG } from '@/lib/config/site';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const iconSizes = [16, 32, 48, 64, 96, 180, 192, 512] as const;

const icons = iconSizes.flatMap((size) => [
  {
    src: `/favicon-dark-${size}.png`,
    sizes: `${size}x${size}`,
    type: 'image/png',
    purpose: 'any',
  },
  {
    src: `/favicon-light-${size}.png`,
    sizes: `${size}x${size}`,
    type: 'image/png',
    purpose: 'any',
  },
]);

export async function GET() {
  return NextResponse.json({
    name: SITE_CONFIG.name,
    short_name: SITE_CONFIG.name,
    description: SITE_CONFIG.description,
    start_url: '/',
    display: 'standalone',
    background_color: '#030916',
    theme_color: '#2A6BFF',
    lang: 'ja',
    orientation: 'portrait',
    icons,
  }, {
    headers: {
      'Content-Type': 'application/manifest+json',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
