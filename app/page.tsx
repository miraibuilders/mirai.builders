import type { Metadata } from 'next';
import React from 'react';
import { SiteHeader } from '@/components/chrome/SiteHeader';
import { SiteFooter } from '@/components/chrome/SiteFooter';
import { HomeHero } from '@/components/hero/HomeHero';
import { CapabilitiesBento } from '@/components/sections/CapabilitiesBento';
import { MigrationWipe } from '@/components/sections/MigrationWipe';
import { FilamentMethod } from '@/components/sections/FilamentMethod';
import { WorkShowcase } from '@/components/sections/WorkShowcase';
import { TeamRoster } from '@/components/sections/TeamRoster';
import { BlogPreview } from '@/components/sections/BlogPreview';
import { FaqAccordion } from '@/components/sections/FaqAccordion';
import { SEOHead } from '@/components/seo/SEOHead';
import { SITE_CONFIG } from '@/lib/config/site';

export const metadata: Metadata = {
  title: SITE_CONFIG.title,
  description: SITE_CONFIG.description,
  keywords: SITE_CONFIG.keywords,
  openGraph: {
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
    type: 'website',
    locale: 'ja_JP',
    images: [
      {
        url: '/api/og?title=MIRAI%20Lab',
        width: 1200,
        height: 630,
        alt: 'MIRAI Lab',
      },
    ],
  },
};

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <SEOHead
        title={SITE_CONFIG.title}
        description={SITE_CONFIG.description}
        path="/"
        locale="ja"
      />
      <SiteHeader />
      <main>
        <HomeHero />
        <CapabilitiesBento />
        <MigrationWipe />
        <FilamentMethod />
        <WorkShowcase />
        <TeamRoster />
        <BlogPreview />
        <FaqAccordion />
      </main>
      <SiteFooter />
    </div>
  );
}
