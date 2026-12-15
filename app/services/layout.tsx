import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/config/metadata';

export const metadata: Metadata = createPageMetadata({
  title: 'Services',
  description:
    '基幹・Webシステム刷新、セキュリティ診断、業務AI・Web開発まで。日本の中小企業のための実務的なITサービスを提供します。',
  path: '/services',
});

export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
