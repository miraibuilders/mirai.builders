import type { Metadata } from 'next';
import { SiteHeader } from '@/components/chrome/SiteHeader';
import { LazySiteFooter } from '@/components/chrome/LazySiteFooter';
import { HomeHero } from '@/components/hero/HomeHero';
import { LazyHomeSections } from '@/components/sections/LazyHomeSections';
import { SITE_CONFIG } from '@/lib/config/site';
import { createPageMetadata } from '@/lib/config/metadata';
import { HOME_FAQS } from '@/lib/content/faq';

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: HOME_FAQS.map((item) => ({
    '@type': 'Question',
    name: item.question.ja,
    acceptedAnswer: { '@type': 'Answer', text: item.answer.ja },
  })),
  url: `${SITE_CONFIG.url}/#faq`,
};

export const metadata: Metadata = createPageMetadata({
  title: SITE_CONFIG.title,
  description: SITE_CONFIG.description,
  path: '/',
  absoluteTitle: true,
});

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SiteHeader />
      <main>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
        <HomeHero />
        <LazyHomeSections />
      </main>
      <LazySiteFooter />
    </div>
  );
}
