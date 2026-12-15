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
import { SITE_CONFIG } from '@/lib/config/site';
import { createPageMetadata } from '@/lib/config/metadata';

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
