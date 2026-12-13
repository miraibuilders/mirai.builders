import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/config/site';

export const metadata: Metadata = {
  title: 'Contact | MIRAI Lab',
  description: 'お問い合わせ - 東京窓口が直接ご返答。Webサイト構築、セキュリティ診断、レガシーマイグレーションのご相談。',
  keywords: [...SITE_CONFIG.keywords, 'Contact', 'お問い合わせ', '相談'],
  openGraph: {
    title: 'Contact | MIRAI Lab',
    description: 'お問い合わせ - 東京窓口が直接ご返答',
    type: 'website',
    locale: 'ja_JP',
    images: [{ url: '/api/og?title=Contact%20MIRAI%20Lab', width: 1200, height: 630 }],
  },
  robots: 'index, follow, noimageindex',
};
