import type { Metadata } from 'next';
import dynamic from 'next/dynamic';
import React from 'react';
import { SiteHeader } from '@/components/chrome/SiteHeader';
import { SiteFooter } from '@/components/chrome/SiteFooter';
import { HomeHero } from '@/components/hero/HomeHero';
import { SITE_CONFIG } from '@/lib/config/site';
import { createPageMetadata } from '@/lib/config/metadata';

const CapabilitiesBento = dynamic(() => import('@/components/sections/CapabilitiesBento').then((m) => m.CapabilitiesBento));
const MigrationWipe = dynamic(() => import('@/components/sections/MigrationWipe').then((m) => m.MigrationWipe));
const FilamentMethod = dynamic(() => import('@/components/sections/FilamentMethod').then((m) => m.FilamentMethod));
const WorkShowcase = dynamic(() => import('@/components/sections/WorkShowcase').then((m) => m.WorkShowcase));
const TeamRoster = dynamic(() => import('@/components/sections/TeamRoster').then((m) => m.TeamRoster));
const BlogPreview = dynamic(() => import('@/components/sections/BlogPreview').then((m) => m.BlogPreview));
const FaqAccordion = dynamic(() => import('@/components/sections/FaqAccordion').then((m) => m.FaqAccordion));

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
