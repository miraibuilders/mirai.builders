import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/config/metadata';
import { getCaseStudyBySlug } from '@/lib/content/work';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const study = getCaseStudyBySlug(slug);
  if (!study) return {};

  return createPageMetadata({
    title: study.title.ja,
    description: study.summary.ja,
    path: `/work/${slug}`,
  });
}

export default function CaseStudyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
