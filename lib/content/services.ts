import type { LocalizedText, ServiceLine } from '../i18n/types';

export interface FilamentStep {
  number: string;
  key: 'audit' | 'secure' | 'modernize' | 'care';
  title: LocalizedText;
  duration: LocalizedText;
  summary: LocalizedText;
  deliverables: LocalizedText[];
}

export interface ServiceDetail {
  slug: ServiceLine;
  number: string;
  kicker: string;
  title: LocalizedText;
  bluePhrase: LocalizedText;
  headlineRest: LocalizedText;
  shortDesc: LocalizedText;
  overview: LocalizedText;
  deliverables: LocalizedText[];
  typicalProblems: LocalizedText[];
  artifactType: 'migration' | 'security' | 'ai-web';
}

export const FILAMENT_STEPS: FilamentStep[] = [
  {
    number: '01',
    key: 'audit',
    title: { ja: '調査・可視化', en: 'Audit' },
    duration: { ja: '1〜2週間', en: '1–2 weeks' },
    summary: {
      ja: 'ソースコード、サーバー構成、公開面の脆弱性を確認し、どこから手をつけるべきかを一枚の設計図に整理します。',
      en: 'We inspect your codebase, server configuration, and public attack surface, turning unknowns into a clear prioritized roadmap.',
    },
    deliverables: [
      { ja: '現状構成図と依存関係の棚卸し', en: 'Architecture map & dependency inventory' },
      { ja: 'リスク・優先度付き改善計画書', en: 'Prioritized risk & modernization plan' },
    ],
  },
  {
    number: '02',
    key: 'secure',
    title: { ja: '防御・基盤整備', en: 'Secure' },
    duration: { ja: '1〜3週間', en: '1–3 weeks' },
    summary: {
      ja: '業務を止めずに、通信暗号化・認証・権限境界・自動バックアップを整備し、事故の起きない土台を先に固めます。',
      en: 'Before rewriting features, we lock down TLS, authentication, access boundaries, and automated backups without downtime.',
    },
    deliverables: [
      { ja: '主要脆弱性の解消とWAF/TLS最適化', en: 'Critical CVE remediation & TLS/WAF hardening' },
      { ja: '再現可能なステージング環境', en: 'Reproducible staging & CI verification' },
    ],
  },
  {
    number: '03',
    key: 'modernize',
    title: { ja: '段階的刷新', en: 'Modernize' },
    duration: { ja: '4〜12週間', en: '4–12 weeks' },
    summary: {
      ja: '老朽化したPHPやレガシー画面を、型安全なNext.js・クラウド基盤や業務AIへ段階的に移行します。一括停止は行いません。',
      en: 'We migrate legacy PHP screens and aging workflows incrementally to typed Next.js, modern databases, and grounded Japanese AI.',
    },
    deliverables: [
      { ja: '並行稼働による安全な切り替え', en: 'Parallel cutover with zero data loss' },
      { ja: '運用手順書・社内向け引き継ぎ資料', en: 'Runbooks & Japanese operator guides' },
    ],
  },
  {
    number: '04',
    key: 'care',
    title: { ja: '伴走・継続保守', en: 'Care' },
    duration: { ja: '月次継続', en: 'Ongoing' },
    summary: {
      ja: '専任エンジニアチームが稼働監視と依存関係の更新を続け、法改正や業務拡大にも迅速に対応します。',
      en: 'Our dedicated engineering team monitors uptime, patches dependencies, and ships steady improvements as your business grows.',
    },
    deliverables: [
      { ja: '稼働監視・月次セキュリティ点検', en: 'Uptime monitoring & monthly security review' },
      { ja: '日本語での定例連絡と小規模改善', en: 'Regular Japanese check-ins & incremental updates' },
    ],
  },
];

export const SERVICES: ServiceDetail[] = [
  {
    slug: 'engineering',
    number: '01',
    kicker: 'ENGINEERING',
    title: { ja: '基幹・Webシステム刷新', en: 'Systems Engineering' },
    bluePhrase: { ja: '止まらない移行', en: 'zero-downtime' },
    headlineRest: {
      ja: '古い基幹システムを、現場が使える速度へ。',
      en: 'Replacing fragile legacy code with calm, reliable architecture.',
    },
    shortDesc: {
      ja: 'サポート切れのPHPや属人化した社内システムを、TypeScript / Next.js / PostgreSQL基盤へ段階的に刷新します。',
      en: 'Incremental modernization of unsupported PHP, legacy ERPs, and brittle internal tools into typed Next.js and PostgreSQL.',
    },
    overview: {
      ja: '長年にわたり継ぎ足されてきた業務システムは、一度に作り直すと現場が混乱します。私たちは既存データベースと並走しながら画面・APIを単位ごとに置き換え、日々の受発注や請求業務を止めずに次世代基盤へ移行します。',
      en: 'Big-bang rewrites disrupt daily operations. We run alongside your existing database and replace modules step by step so invoicing, inventory, and customer workflows never stall.',
    },
    deliverables: [
      {
        ja: 'PHP / レガシーWebの段階的Next.js移行',
        en: 'Incremental PHP-to-Next.js strangler migration',
      },
      {
        ja: '業務DBの正規化と検索・集計の高速化',
        en: 'Database schema normalization & query optimization',
      },
      {
        ja: '自動テストとロールバック可能なデプロイ基盤',
        en: 'Automated test suites & rollback-ready CI/CD pipelines',
      },
    ],
    typicalProblems: [
      {
        ja: '開発元と連絡が取れず、PHP 5系や古いサーバーのまま放置している',
        en: 'Original vendor is unreachable and the app still runs on unsupported PHP 5/7',
      },
      {
        ja: 'CSVの手作業転記が多く、締め処理のたびに残業が発生している',
        en: 'Manual CSV exports between systems cause bottlenecks at month-end close',
      },
      {
        ja: 'モバイルや社外から安全に確認できる画面がない',
        en: 'No secure mobile or remote browser access for field staff',
      },
    ],
    artifactType: 'migration',
  },
  {
    slug: 'security',
    number: '02',
    kicker: 'SECURITY',
    title: { ja: '脆弱性診断・セキュリティ強化', en: 'Security & Hardening' },
    bluePhrase: { ja: '静かな防御', en: 'quiet resilience' },
    headlineRest: {
      ja: '公開面の穴を塞ぎ、取引先に説明できる安全性を。',
      en: 'Closing real exposures so you can answer security questionnaires with confidence.',
    },
    shortDesc: {
      ja: 'Webアプリ・サーバー・認証設計の診断から修正実装までを一貫担当。診断書を渡して終わりにしません。',
      en: 'From vulnerability discovery to patched code: we fix exposed admin paths, weak auth, and misconfigured cloud permissions.',
    },
    overview: {
      ja: '大企業との取引開始時や定期チェックで求められるセキュリティ要件に対し、現場が無理なく運用できる対策を設計・実装します。指摘事項をリストアップするだけでなく、実際のコード修正まで私たちが責任を持って完了させます。',
      en: 'Enterprise clients increasingly require clear security posture from SMB partners. We do not hand over a PDF of problems and walk away—our engineers patch the code and harden your infrastructure.',
    },
    deliverables: [
      {
        ja: 'OWASP準拠のアプリケーション診断と改修実装',
        en: 'OWASP-aligned web vulnerability audit & direct code patching',
      },
      {
        ja: '多要素認証（MFA）・SSO・最小権限アクセス設計',
        en: 'MFA, SSO, and least-privilege role enforcement',
      },
      {
        ja: 'バックアップ検証とインシデント初動手順の整備',
        en: 'Verified backup recovery drills & incident runbooks',
      },
    ],
    typicalProblems: [
      {
        ja: 'WordPressや管理画面のURLが外部から丸見えになっている',
        en: 'Admin consoles and outdated CMS plugins are publicly exposed',
      },
      {
        ja: '取引先のセキュリティチェックシートへの回答に困っている',
        en: 'Struggling to pass enterprise vendor security assessments',
      },
      {
        ja: '退職者のアカウント管理やログ監査の仕組みがない',
        en: 'No centralized audit log or offboarding access revocation',
      },
    ],
    artifactType: 'security',
  },
  {
    slug: 'ai-web',
    number: '03',
    kicker: 'AI & WEB',
    title: { ja: '実務AI連携・Web開発', en: 'AI & Web Systems' },
    bluePhrase: { ja: '確かな根拠', en: 'grounded clarity' },
    headlineRest: {
      ja: '社内規定や過去案件に基づく、誤りの少ないAI活用とWeb刷新。',
      en: 'Fast web experiences and Japanese AI workflows anchored in your verified documents.',
    },
    shortDesc: {
      ja: '社内マニュアル検索、問い合わせ下書き支援、高速なコーポレート/ECサイト構築を実務に定着する形で実装します。',
      en: 'Internal document search, inquiry triage, and fast customer-facing web platforms built for measurable daily savings.',
    },
    overview: {
      ja: '流行りのAIチャットを置くだけでは現場は使われません。既存の業務システム・社内PDF・FAQと安全に連携し、回答の出典を明示したうえで人間の確認フローに組み込むことで、問い合わせ対応や見積作成の負荷を確実に減らします。',
      en: 'Standalone chatbots rarely stick. We connect AI strictly to your approved knowledge base with source citations and human review steps, paired with fast, accessible Next.js web interfaces.',
    },
    deliverables: [
      {
        ja: '出典明記型の社内ナレッジ検索・問診/問い合わせ支援',
        en: 'Citation-backed Japanese RAG search & intake triage',
      },
      {
        ja: '高速・多言語対応コーポレートサイトおよびEC連携基盤',
        en: 'High-speed bilingual corporate sites & commerce integrations',
      },
      {
        ja: '入力データ非学習設定と監査ログ付きAPIゲートウェイ',
        en: 'Zero-training API boundaries with full audit logging',
      },
    ],
    typicalProblems: [
      {
        ja: 'ベテラン社員に問い合わせが集中し、対応履歴が共有されない',
        en: 'Senior staff spend hours answering repeated internal and client questions',
      },
      {
        ja: 'Webサイトが重く、スマートフォンでの問い合わせ導線が機能していない',
        en: 'Slow corporate site loses mobile inquiries before the page loads',
      },
      {
        ja: 'AIを使いたいが、社外秘データの流出や誤回答が心配で踏み切れない',
        en: 'Concerned about data leakage and hallucinations in customer-facing AI',
      },
    ],
    artifactType: 'ai-web',
  },
];

export function getServiceBySlug(slug: string): ServiceDetail | undefined {
  return SERVICES.find((s) => s.slug === slug);
}
