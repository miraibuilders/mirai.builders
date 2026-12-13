import type { LocalizedText, ServiceLine } from '../i18n/types';

export interface BlogArticle {
  slug: string;
  serviceLine: ServiceLine;
  publishedAt: string;
  readMinutes: number;
  featured?: boolean;
  authorId: 'kenji' | 'elena' | 'david';
  title: LocalizedText;
  bluePhrase: LocalizedText;
  excerpt: LocalizedText;
  sections: {
    heading: LocalizedText;
    paragraphs: LocalizedText[];
    codeArtifact?: {
      filename: string;
      caption: LocalizedText;
      code: string;
    };
  }[];
}

export interface CmsBlogAdapter {
  listArticles(filter?: ServiceLine | 'all'): Promise<BlogArticle[]>;
  getArticleBySlug(slug: string): Promise<BlogArticle | undefined>;
}

const SEED_ARTICLES: BlogArticle[] = [
  {
    slug: 'strangler-pattern-legacy-php-migration',
    serviceLine: 'engineering',
    publishedAt: '2026-11-28',
    readMinutes: 6,
    featured: true,
    authorId: 'kenji',
    title: {
      ja: '10年稼働したPHPシステムを、業務を止めずに刷新する手順',
      en: 'How to migrate a 10-year-old PHP system without stopping daily operations',
    },
    bluePhrase: { ja: '止めずに刷新', en: 'without stopping' },
    excerpt: {
      ja: '「すべて作り直す」計画が失敗しやすい理由と、既存DBを活かしながら1画面ずつ安全に置き換える実務的な進め方を解説します。',
      en: 'Why big-bang rewrites stall in SMBs, and how an incremental strangler proxy lets you replace screens one workflow at a time.',
    },
    sections: [
      {
        heading: {
          ja: 'なぜ一括リニューアルは現場を止めるのか',
          en: 'Why full rewrites stall mid-flight',
        },
        paragraphs: [
          {
            ja: '長年使われてきた業務システムには、仕様書に書かれていない例外処理や、経理・倉庫担当者の暗黙の運用が必ず組み込まれています。半年かけて一斉に切り替えようとすると、本番当日に初めてその例外が表面化します。',
            en: 'Long-running internal tools encode years of undocumented edge cases and month-end workarounds. Waiting six months for a single cutover concentrates every surprise into one risky weekend.',
          },
          {
            ja: '私たちが採用するのは、入口にリバースプロキシを置き、請求や在庫検索など負担の大きい機能から順に新しいNext.js画面へルーティングを切り替える手法です。',
            en: 'Instead, we place a thin routing layer in front of the legacy app and move one high-pain workflow at a time onto typed Next.js endpoints while sharing the database safely.',
          },
        ],
        codeArtifact: {
          filename: 'middleware.ts',
          caption: {
            ja: '段階移行中のパス単位ルーティング例（旧システムと並行稼働）',
            en: 'Incremental route handoff during parallel migration',
          },
          code: `export function routeLegacyOrModern(pathname: string) {
  const migratedPrefixes = ['/orders/search', '/invoices/export', '/api/v2/'];
  const isMigrated = migratedPrefixes.some((p) => pathname.startsWith(p));
  return isMigrated ? 'nextjs-app' : 'legacy-php-upstream';
}`,
        },
      },
      {
        heading: {
          ja: '最初の2週間で必ず行うこと',
          en: 'What happens in the first two weeks',
        },
        paragraphs: [
          {
            ja: 'コードを書く前に、まずは本番DBのバックアップ復元訓練と、主要画面の操作ログ計測を行います。安全に戻せる手順を先に作ることで、経営層も現場も安心して移行を進められます。',
            en: 'Before writing replacement UI, we verify database backup restoration and trace real daily queries. Knowing you can roll back in minutes removes fear from every deployment.',
          },
        ],
      },
    ],
  },
  {
    slug: 'smb-security-checklist-before-enterprise-audit',
    serviceLine: 'security',
    publishedAt: '2026-11-12',
    readMinutes: 5,
    authorId: 'elena',
    title: {
      ja: '大手取引先のセキュリティチェックシートで最初に確認される5項目',
      en: 'Five technical checks enterprise clients inspect first in vendor security audits',
    },
    bluePhrase: { ja: '最初に確認される5項目', en: 'inspect first' },
    excerpt: {
      ja: '管理画面の露出やTLS設定など、高額な専用ツールを入れる前に自社のWeb基盤で直ちに点検・改善できるポイントを整理しました。',
      en: 'Before buying expensive security suites, verify these five public-facing fundamentals—from admin exposure to strict TLS and CSP headers.',
    },
    sections: [
      {
        heading: {
          ja: '外部から見える「入口」の整理が最優先',
          en: 'Start with what anyone can see from the outside',
        },
        paragraphs: [
          {
            ja: '取引先の情報システム部門が最初に見るのは、社内の深い設計ではなく「公開ドメインに明らかな隙がないか」です。古いTLS 1.0/1.1の許可、/wp-admin やテスト環境の公開放置は即座に指摘対象になります。',
            en: 'Enterprise reviewers check your public surface first: deprecated TLS protocols, exposed /admin or staging URLs, and missing security headers immediately trigger follow-up flags.',
          },
        ],
        codeArtifact: {
          filename: 'headers.config.ts',
          caption: {
            ja: '本番環境で最低限設定すべきレスポンスヘッダ例',
            en: 'Baseline security response headers for production portals',
          },
          code: `export const securityHeaders = {
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};`,
        },
      },
      {
        heading: {
          ja: '診断結果を「直し切る」体制の重要性',
          en: 'Why remediation matters more than a PDF report',
        },
        paragraphs: [
          {
            ja: '診断レポートを受け取っても、修正できるエンジニアがいなければ状態は変わりません。MIRAI Labでは診断からパッチ適用・再検証までを同じチームが担当します。',
            en: 'A vulnerability PDF helps nobody if nobody patches the codebase. Our security engineers sit alongside application engineers to ship and re-verify every fix.',
          },
        ],
      },
    ],
  },
  {
    slug: 'grounded-japanese-ai-for-internal-ops',
    serviceLine: 'ai-web',
    publishedAt: '2026-10-29',
    readMinutes: 7,
    authorId: 'david',
    title: {
      ja: '「間違えない日本語AI」を社内規定検索に組み込むための設計条件',
      en: 'Designing Japanese AI workflows that cite internal policies instead of guessing',
    },
    bluePhrase: { ja: '間違えない', en: 'instead of guessing' },
    excerpt: {
      ja: '生成AIの業務導入で最も多い失敗は、根拠のない回答を社員がそのまま顧客へ送ってしまうことです。出典明記と確認導線の作り方を紹介します。',
      en: 'The biggest risk in business AI is fluent fabrication. Here is how we enforce strict document citations, PII masking, and human sign-off.',
    },
    sections: [
      {
        heading: {
          ja: '自由回答ではなく「根拠付きの要約」に徹する',
          en: 'Scope AI to grounded summaries, not open-ended speculation',
        },
        paragraphs: [
          {
            ja: '社内マニュアルや製品仕様書を検索する用途では、AIに創造性は不要です。該当段落が見つかればファイル名とページ番号を添えて要約し、見つからなければ「社内資料に記載がありません」と正直に返す設計が信頼につながります。',
            en: 'Internal policy assistants should never improvise. If the source chunk exists, return the summary with document title and section; if not, state clearly that no approved record was found.',
          },
        ],
        codeArtifact: {
          filename: 'rag-policy.ts',
          caption: {
            ja: '根拠スコアが閾値未満の場合に推測回答を止めるガード処理',
            en: 'Confidence threshold guard preventing ungrounded answers',
          },
          code: `export function evaluateCitationMatch(topScore: number, chunks: { source: string }[]) {
  if (chunks.length === 0 || topScore < 0.72) {
    return { status: 'not_found', answer: '該当する社内規定が見つかりませんでした。' };
  }
  return { status: 'grounded', sources: chunks.map((c) => c.source) };
}`,
        },
      },
    ],
  },
  {
    slug: 'readable-japanese-web-typography-for-b2b',
    serviceLine: 'ai-web',
    publishedAt: '2026-10-14',
    readMinutes: 4,
    authorId: 'kenji',
    title: {
      ja: 'B2B企業のWebサイトで「信頼感」を損なわない日本語組版の基本',
      en: 'Japanese web typography details that quietly build B2B trust',
    },
    bluePhrase: { ja: '信頼感', en: 'B2B trust' },
    excerpt: {
      ja: '英文テンプレートをそのまま日本語に当てはめると起きる不自然な改行や行間詰まりを、CSSとフォント選定で解消する方法をまとめました。',
      en: 'Applying English CSS defaults to Japanese text causes cramped lines and awkward breaks. These concrete CSS settings fix readability immediately.',
    },
    sections: [
      {
        heading: {
          ja: '行間1.9と文節改行が読みやすさを決める',
          en: 'Line-height 1.9 and phrase-aware wrapping',
        },
        paragraphs: [
          {
            ja: '漢字と仮名が混じる日本語は、英語と同じ line-height: 1.5 では行が詰まって見えます。本文は1.85〜1.95を確保し、見出しには word-break: auto-phrase や意図した改行位置を指定することで、PCでもスマートフォンでも品位ある読み心地になります。',
            en: 'Dense kanji-kana paragraphs look cramped at English line heights. Setting body line-height near 1.9 and controlling phrase breaks on headings gives immediate editorial calm across screens.',
          },
        ],
      },
    ],
  },
];

class MockCmsBlogAdapter implements CmsBlogAdapter {
  async listArticles(filter: ServiceLine | 'all' = 'all'): Promise<BlogArticle[]> {
    const items =
      filter === 'all'
        ? SEED_ARTICLES
        : SEED_ARTICLES.filter((a) => a.serviceLine === filter);
    return [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  }

  async getArticleBySlug(slug: string): Promise<BlogArticle | undefined> {
    return SEED_ARTICLES.find((a) => a.slug === slug);
  }
}

/**
 * Single adapter export: swapping to the live CMS API requires changing only this binding.
 */
export const blogCms: CmsBlogAdapter = new MockCmsBlogAdapter();

export function listArticlesSync(filter: ServiceLine | 'all' = 'all'): BlogArticle[] {
  const items =
    filter === 'all'
      ? SEED_ARTICLES
      : SEED_ARTICLES.filter((a) => a.serviceLine === filter);
  return [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function getArticleSync(slug: string): BlogArticle | undefined {
  return SEED_ARTICLES.find((a) => a.slug === slug);
}
