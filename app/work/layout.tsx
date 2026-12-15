import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/config/metadata';

export const metadata: Metadata = createPageMetadata({
  title: 'Work',
  description:
    'MIRAI Labのチームによる基幹システム刷新、セキュリティ改善、AI/Web開発の厳選実績をご紹介します。',
  path: '/work',
});

export default function WorkLayout({ children }: { children: React.ReactNode }) {
  return children;
}
