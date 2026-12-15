import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/config/metadata';

export const metadata: Metadata = createPageMetadata({
  title: 'Terms of Use',
  description:
    'MIRAI Labウェブサイトの利用規約。無料Webサイト診断の適用範囲、実績記載、免責事項について定めています。',
  path: '/terms',
});

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
