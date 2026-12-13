import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/config/site';

export const metadata: Metadata = {
  title: 'Bot | MIRAI Lab',
  description: 'パッシブ診断クローラー (/bot) - robots.txt 遵守、非侵入HTTPヘッダー検査、ドメイン除外窓口。',
  keywords: [...SITE_CONFIG.keywords, 'Bot', 'クローラー', 'パッシブ診断', 'ドメイン除外'],
  openGraph: {
    title: 'Bot | MIRAI Lab',
    description: 'パッシブ診断クローラー (/bot)',
    type: 'website',
    locale: 'ja_JP',
  },
  robots: 'index, follow, noimageindex',
};
