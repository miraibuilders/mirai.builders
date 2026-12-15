import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/config/metadata';
import { getArticleSync } from '@/lib/content/blog';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleSync(slug);
  if (!article) return {};

  return createPageMetadata({
    title: article.title.ja,
    description: article.excerpt.ja,
    path: `/blog/${slug}`,
    type: 'article',
  });
}

export default function BlogArticleLayout({ children }: { children: React.ReactNode }) {
  return children;
}
