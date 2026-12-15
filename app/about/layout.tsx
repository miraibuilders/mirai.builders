import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/config/metadata';

export const metadata: Metadata = createPageMetadata({
  title: 'About',
  description:
    'MIRAI Labは、日本の中小企業に寄り添うエンジニアリング・セキュリティ・AI/Webパートナーです。東京を拠点に、日本語で直接支援します。',
  path: '/about',
});

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
