import type { Metadata, Viewport } from 'next';
import './globals.css';
import { LocaleProvider } from '@/components/providers/LocaleProvider';
import { MotionShell } from '@/components/providers/MotionShell';
import { DeferredCommandPalette } from '@/components/chrome/DeferredCommandPalette';
import { HorizonScrollRail } from '@/components/brand/HorizonScrollRail';
import { AdminStoreProvider } from '@/components/admin/AdminStoreProvider';
import { LeadBotStoreProvider } from '@/components/leadbot/LeadBotStoreProvider';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { baseMetadata } from '@/lib/config/seo';
import { StructuredData } from '@/components/seo/StructuredData';

export const metadata: Metadata = baseMetadata;

export const viewport: Viewport = {
  themeColor: [
    { color: '#2A6BFF', media: '(prefers-color-scheme: light)' },
    { color: '#030916', media: '(prefers-color-scheme: dark)' },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ja"
      data-scroll-behavior="smooth"
      className="font-sans antialiased"
    >
      <body
        suppressHydrationWarning
        className="font-sans antialiased bg-[#030916] text-[#0A1530] selection:bg-[#2A6BFF]/25"
      >
        <StructuredData />
        <LocaleProvider>
          <AdminStoreProvider>
            <LeadBotStoreProvider>
              <MotionShell>
                <HorizonScrollRail />
                {children}
                <DeferredCommandPalette />
              </MotionShell>
            </LeadBotStoreProvider>
          </AdminStoreProvider>
        </LocaleProvider>
        {process.env.VERCEL ? (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        ) : null}
      </body>
    </html>
  );
}
