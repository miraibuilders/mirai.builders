import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/config/metadata';

export const metadata: Metadata = createPageMetadata({
  title: 'Contact',
  description:
    '無料Webサイト診断、基幹システム刷新、セキュリティ相談のご依頼はMIRAI Labへ。東京拠点・日本語対応で、2営業日以内にご返信します。',
  path: '/contact',
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
