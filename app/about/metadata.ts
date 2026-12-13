import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/config/site';

export const metadata: Metadata = {
  title: 'About | MIRAI Lab',
  description: 'MIRAI Labについて - 小さなチームだからこそ、顔の見える責任を。Small enough to know every line, candid enough to trust.',
  keywords: [...SITE_CONFIG.keywords, 'About', '私たちについて', 'チーム'],
  openGraph: {
    title: 'About | MIRAI Lab',
    description: 'MIRAI Labについて - 日本の中小企業に寄り添うエンジニアリング・セキュリティ・AI/Webパートナー',
    type: 'website',
    locale: 'ja_JP',
    images: [{ url: '/api/og?title=About%20MIRAI%20Lab', width: 1200, height: 630 }],
  },
};
