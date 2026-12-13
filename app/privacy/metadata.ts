import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/config/site';

export const metadata: Metadata = {
  title: 'Privacy | MIRAI Lab',
  description: 'プライバシーポリシー - APPI、特定電子メール法に準拠した個人情報の取り扱いについて。',
  keywords: [...SITE_CONFIG.keywords, 'Privacy', 'プライバシー', 'APPI'],
  openGraph: {
    title: 'Privacy | MIRAI Lab',
    description: 'プライバシーポリシー',
    type: 'website',
    locale: 'ja_JP',
  },
  robots: 'index, follow, noimageindex',
};
