export const SITE_CONFIG = {
  url: process.env.NEXT_PUBLIC_APP_URL || 'https://mirai.builders',
  name: 'MIRAI Lab',
  title: 'MIRAI Lab｜今のシステムを、未来へ。',
  tagline: '日本の中小企業に寄り添うエンジニアリング・セキュリティ・AI/Webパートナー',
  description:
    '日本の中小企業に寄り添うエンジニアリング・セキュリティ・AI/Webパートナー。既存システムの安全な刷新から脆弱性診断、業務AI導入まで一貫して支援します。',
  email: 'privacy@mirailab.jp',
  address: '〒150-0002 東京都渋谷区渋谷2-24-12 渋谷スクランブルスクエア 39F',
  phone: '+81-3-0000-0000',
  languages: ['ja', 'en'],
  defaultLocale: 'ja',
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
};

export const NAVIGATION = [
  { name: 'ホーム', href: '/', locale: { ja: 'ホーム', en: 'Home' } },
  { name: 'About', href: '/about', locale: { ja: 'About', en: 'About' } },
  { name: 'Services', href: '/services', locale: { ja: 'Services', en: 'Services' } },
  { name: 'Work', href: '/work', locale: { ja: 'Work', en: 'Work' } },
  { name: 'Blog', href: '/blog', locale: { ja: 'Blog', en: 'Blog' } },
  { name: 'Contact', href: '/contact', locale: { ja: 'Contact', en: 'Contact' } },
];
