import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/config/metadata';

export const metadata: Metadata = createPageMetadata({
  title: 'Privacy Policy',
  description:
    'MIRAI Labの個人情報保護方針。取得する情報、利用目的、第三者提供、AI学習への非利用、開示・削除請求の窓口を明示します。',
  path: '/privacy',
});

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
