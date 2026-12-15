import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/config/metadata';

export const metadata: Metadata = createPageMetadata({
  title: 'Lead Bot Privacy Notice',
  description:
    'MIRAI Labの法人情報収集・パッシブ診断通知に関するプライバシー方針。データソース、保持期間、オプトアウト手続きを掲載しています。',
  path: '/privacy/leadbot',
});

export default function LeadBotPrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
