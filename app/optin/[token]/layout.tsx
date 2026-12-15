import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Opt-in',
  robots: { index: false, follow: false, noarchive: true, nosnippet: true },
};

export default function OptInLayout({ children }: { children: React.ReactNode }) {
  return children;
}
