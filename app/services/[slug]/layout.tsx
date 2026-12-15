import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/config/metadata';
import { getServiceBySlug } from '@/lib/content/services';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const service = getServiceBySlug(slug);
  if (!service) return {};

  return createPageMetadata({
    title: service.title.ja,
    description: service.shortDesc.ja,
    path: `/services/${slug}`,
  });
}

export default function ServiceDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
