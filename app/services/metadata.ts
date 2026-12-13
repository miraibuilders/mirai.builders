import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/config/site';

export const metadata: Metadata = {
  title: 'Services | MIRAI Lab',
  description: 'Webサイト構築・ヘルスチェック・レガシーマイグレーション・社内システム・保守 retainer。日本の中小企業向けエンジニアリングサービス。',
  keywords: [...SITE_CONFIG.keywords, 'Services', 'Webサイト構築', 'ヘルスチェック', 'レガシーマイグレーション'],
  openGraph: {
    title: 'Services | MIRAI Lab',
    description: 'Webサイト構築・ヘルスチェック・レガシーマイグレーション・社内システム・保守 retainer',
    type: 'website',
    locale: 'ja_JP',
    images: [{ url: '/api/og?title=Services%20MIRAI%20Lab', width: 1200, height: 630 }],
  },
};
