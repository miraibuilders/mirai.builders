import { SERVICES } from './content/services';
import { CASE_STUDIES } from './content/work';
import { listArticlesSync } from './content/blog';
import type { Locale } from './i18n/types';

export interface SearchItem {
  id: string;
  category: 'page' | 'service' | 'work' | 'blog';
  categoryLabel: { ja: string; en: string };
  title: string;
  subtitle: string;
  href: string;
  keywords: string;
}

export function buildSearchIndex(locale: Locale): SearchItem[] {
  const pages: SearchItem[] = [
    {
      id: 'page-home',
      category: 'page',
      categoryLabel: { ja: 'ページ', en: 'Page' },
      title: locale === 'ja' ? 'ホーム（無料Webサイト診断）' : 'Home & Free Health Check',
      subtitle: locale === 'ja' ? 'MIRAI Lab トップページ' : 'Orbital Dawn & overview',
      href: '/',
      keywords: 'home top health check 無料診断 トップ',
    },
    {
      id: 'page-services',
      category: 'page',
      categoryLabel: { ja: 'ページ', en: 'Page' },
      title: locale === 'ja' ? 'サービス一覧' : 'Services Overview',
      subtitle:
        locale === 'ja'
          ? 'エンジニアリング・セキュリティ・AI/Web'
          : 'Engineering, Security, AI & Web',
      href: '/services',
      keywords: 'services サービス 開発 セキュリティ AI',
    },
    {
      id: 'page-work',
      category: 'page',
      categoryLabel: { ja: 'ページ', en: 'Page' },
      title: locale === 'ja' ? '実績紹介' : 'Selected Work',
      subtitle:
        locale === 'ja'
          ? 'チームメンバーによる厳選実績'
          : 'Selected work by our team',
      href: '/work',
      keywords: 'work case studies 実績 事例',
    },
    {
      id: 'page-about',
      category: 'page',
      categoryLabel: { ja: 'ページ', en: 'Page' },
      title: locale === 'ja' ? '私たちについて' : 'About MIRAI Lab',
      subtitle:
        locale === 'ja'
          ? '担当メンバーと3つの約束'
          : 'Our team, values & commitments',
      href: '/about',
      keywords: 'about team チーム メンバー 会社概要',
    },
    {
      id: 'page-blog',
      category: 'page',
      categoryLabel: { ja: 'ページ', en: 'Page' },
      title: locale === 'ja' ? '技術ノート / ブログ' : 'Engineering Journal / Blog',
      subtitle:
        locale === 'ja'
          ? 'システム刷新・セキュリティ・AIの実務知見'
          : 'Notes on migration, security & Japanese AI',
      href: '/blog',
      keywords: 'blog articles journal ブログ 技術記事',
    },
    {
      id: 'page-contact',
      category: 'page',
      categoryLabel: { ja: 'ページ', en: 'Page' },
      title: locale === 'ja' ? 'お問い合わせ' : 'Contact Us',
      subtitle:
        locale === 'ja'
          ? '日本語で相談する（NDA対応可）'
          : 'Get in touch in Japanese or English',
      href: '/contact',
      keywords: 'contact inquiry 相談 お問い合わせ NDA',
    },
  ];

  const serviceItems: SearchItem[] = SERVICES.map((s) => ({
    id: `service-${s.slug}`,
    category: 'service',
    categoryLabel: { ja: 'サービス', en: 'Service' },
    title: s.title[locale],
    subtitle: s.shortDesc[locale],
    href: `/services/${s.slug}`,
    keywords: `${s.kicker} ${s.title.ja} ${s.title.en} ${s.shortDesc.ja} ${s.shortDesc.en}`,
  }));

  const workItems: SearchItem[] = CASE_STUDIES.map((w) => ({
    id: `work-${w.slug}`,
    category: 'work',
    categoryLabel: { ja: '実績', en: 'Work' },
    title: w.title[locale],
    subtitle: w.clientIndustry[locale],
    href: `/work/${w.slug}`,
    keywords: `${w.title.ja} ${w.title.en} ${w.clientIndustry.ja} ${w.stack.join(' ')}`,
  }));

  const blogItems: SearchItem[] = listArticlesSync('all').map((b) => ({
    id: `blog-${b.slug}`,
    category: 'blog',
    categoryLabel: { ja: '記事', en: 'Article' },
    title: b.title[locale],
    subtitle: b.excerpt[locale],
    href: `/blog/${b.slug}`,
    keywords: `${b.title.ja} ${b.title.en} ${b.serviceLine}`,
  }));

  return [...pages, ...serviceItems, ...workItems, ...blogItems];
}

export function filterSearchItems(items: SearchItem[], query: string): SearchItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items.slice(0, 8);
  const terms = q.split(/\s+/).filter(Boolean);
  return items.filter((item) => {
    const haystack = `${item.title} ${item.subtitle} ${item.keywords}`.toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}
