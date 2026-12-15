import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/config/metadata';

export const metadata: Metadata = createPageMetadata({
  title: 'Privacy Request',
  description:
    'MIRAI Labが保有する法人情報の開示・訂正・削除・配信停止をご請求いただけます。',
  path: '/privacy/request',
});

export default function PrivacyRequestLayout({ children }: { children: React.ReactNode }) {
  return children;
}
