import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/config/site';

export const metadata: Metadata = {
  title: 'Terms | MIRAI Lab',
  description: '利用規約 - MIRAI Labのサービス利用条件。',
  keywords: [...SITE_CONFIG.keywords, 'Terms', '利用規約'],
  openGraph: {
    title: 'Terms | MIRAI Lab',
    description: '利用規約',
    type: 'website',
    locale: 'ja_JP',
  },
  robots: 'index, follow, noimageindex',
};
