import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/config/metadata';

export const metadata: Metadata = createPageMetadata({
  title: 'Blog',
  description:
    '中小企業のシステム刷新、セキュリティ、AI/Web活用に関するMIRAI Labの技術ノートと実務知見。',
  path: '/blog',
});

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return children;
}
