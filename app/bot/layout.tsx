import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/config/metadata';

export const metadata: Metadata = createPageMetadata({
  title: 'Passive Inspection Bot',
  description:
    'MIRAI Labのパッシブ診断クローラー（MIRAILabBot）のアクセス原則、robots.txt遵守、ドメイン除外（オプトアウト）窓口。',
  path: '/bot',
});

export default function BotLayout({ children }: { children: React.ReactNode }) {
  return children;
}
