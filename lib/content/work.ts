import type { LocalizedText, ServiceLine } from '../i18n/types';

export interface CaseStudy {
  slug: string;
  serviceLine: ServiceLine;
  attribution: LocalizedText;
  clientIndustry: LocalizedText;
  title: LocalizedText;
  bluePhrase: LocalizedText;
  summary: LocalizedText;
  timeframe: LocalizedText;
  role: LocalizedText;
  stack: string[];
  outcomeMetric: {
    value: string;
    label: LocalizedText;
  };
  beforeState: LocalizedText;
  afterState: LocalizedText;
  architectureNotes: LocalizedText[];
  screenPreview: {
    caption: LocalizedText;
    tableHeaders: [string, string, string];
    rows: [string, string, string][];
    highlightStatus: string;
  };
}

export const CASE_STUDIES: CaseStudy[] = [
  {
    slug: 'wholesaler-erp-migration',
    serviceLine: 'engineering',
    attribution: {
      ja: 'チームメンバーによる実績',
      en: 'Selected work by our team',
    },
    clientIndustry: { ja: 'B2B食品卸売・物流', en: 'B2B Food Wholesale & Distribution' },
    title: {
      ja: '120万件超の受発注データを抱える卸売基幹システムの無停止刷新',
      en: 'Zero-downtime migration of a 1.2M-record wholesale order platform',
    },
    bluePhrase: { ja: '無停止刷新', en: 'Zero-downtime' },
    summary: {
      ja: 'PHP 5.6で稼働していた14年目の受発注・請求システムを、日々の出荷業務を止めることなくNext.js＋PostgreSQL構成へ段階移行しました。',
      en: 'Incrementally replaced a 14-year-old PHP 5.6 ordering and invoicing system with Next.js and PostgreSQL without halting daily warehouse dispatch.',
    },
    timeframe: { ja: '10週間（段階移行）', en: '10 weeks (phased cutover)' },
    role: {
      ja: 'アーキテクチャ設計・DB移行・フロント/API実装',
      en: 'Architecture, DB migration, full-stack delivery',
    },
    stack: ['Next.js', 'TypeScript', 'PostgreSQL', 'Playwright'],
    outcomeMetric: {
      value: '1.2M+',
      label: {
        ja: '移行完了・稼働中レコード数（欠損ゼロ）',
        en: 'Production records migrated with zero loss',
      },
    },
    beforeState: {
      ja: '単一サーバー上のPHP 5.6、手書きSQL、毎朝30分のCSV手作業バッチ処理。画面表示に4〜7秒を要していました。',
      en: 'Single-server PHP 5.6, inline SQL, and a 30-minute manual CSV batch every morning. Page loads averaged 4–7 seconds.',
    },
    afterState: {
      ja: '正規化PostgreSQL＋型安全APIへ移行し、在庫引当と請求集計を自動化。検索応答は180ms未満に短縮されました。',
      en: 'Normalized PostgreSQL with typed APIs, automated stock allocation, and sub-180ms search across 1.2M+ historical orders.',
    },
    architectureNotes: [
      {
        ja: 'Stranglerパターンにより、出荷・請求・マスタ管理の順に1モジュールずつ新画面へ切り替え。',
        en: 'Applied the Strangler Fig pattern to switch shipping, invoicing, and catalog modules one by one.',
      },
      {
        ja: '夜間バッチと並行してダブルライト検証を実施し、会計数値の1円単位での一致を確認。',
        en: 'Ran shadow-write verification in parallel to guarantee exact yen-level accounting parity.',
      },
    ],
    screenPreview: {
      caption: {
        ja: '刷新後の受発注・在庫引当ワークスペース',
        en: 'Modernized order & inventory allocation view',
      },
      tableHeaders: ['受注番号 / Order', '出荷拠点 / Hub', '引当状態 / Status'],
      rows: [
        ['ORD-2026-88412', '東京第2冷蔵センター', '引当済 · 14:20出荷'],
        ['ORD-2026-88413', '横浜ベイ倉庫', '検品中 · 残4点'],
        ['ORD-2026-88414', 'さいたま配送所', '手配完了 · 伝票発行'],
      ],
      highlightStatus: 'Synced · 142ms',
    },
  },
  {
    slug: 'precision-mfg-security-hardening',
    serviceLine: 'security',
    attribution: {
      ja: 'チームメンバーによる実績',
      en: 'Selected work by our team',
    },
    clientIndustry: { ja: '精密機器・部品製造', en: 'Precision Component Manufacturing' },
    title: {
      ja: '取引先向け図面ポータルの脆弱性解消と多要素認証（MFA）導入',
      en: 'Vulnerability remediation & MFA rollout for a supplier drawing portal',
    },
    bluePhrase: { ja: '脆弱性解消', en: 'Vulnerability remediation' },
    summary: {
      ja: '大手取引先からのセキュリティ監査指摘を受け、公開ポータルのアクセス制御不備・旧TLS設定・露出管理画面を3週間で修正しました。',
      en: 'Following an enterprise customer audit, we resolved broken object-level access controls, legacy TLS, and exposed admin paths within 3 weeks.',
    },
    timeframe: { ja: '3週間', en: '3 weeks' },
    role: {
      ja: '脆弱性診断・コード修正・認証基盤構築',
      en: 'Security audit, code patching, auth hardening',
    },
    stack: ['OIDC / MFA', 'WAF', 'Node.js', 'PostgreSQL RLS'],
    outcomeMetric: {
      value: '14 / 14',
      label: {
        ja: '検出された高・中リスク指摘事項をすべて改修完了',
        en: 'High & medium audit findings patched and re-verified',
      },
    },
    beforeState: {
      ja: '図面PDFのURL連番推測が可能で、管理画面もIP制限なしに公開されていました。',
      en: 'Sequential PDF URLs lacked ownership checks and the admin dashboard was exposed without IP restrictions.',
    },
    afterState: {
      ja: '署名付き短命URL、行レベルアクセス制御（RLS）、社員・取引先ごとのMFAを実装し監査を通過。',
      en: 'Signed short-lived URLs, PostgreSQL row-level security, and mandatory MFA passed re-inspection on first review.',
    },
    architectureNotes: [
      {
        ja: '既存ユーザーのパスワード強制リセットを行わず、ログイン時の段階的MFA登録導線を設計。',
        en: 'Designed progressive MFA enrollment on next sign-in without locking out active suppliers.',
      },
      {
        ja: 'すべての図面ダウンロード履歴を改ざん検知可能な監査テーブルへ記録。',
        en: 'Logged all drawing downloads to an append-only audit trail for ISO/ISMS reviews.',
      },
    ],
    screenPreview: {
      caption: {
        ja: '図面アクセス監査・認証ステータス画面',
        en: 'Drawing portal access & audit control view',
      },
      tableHeaders: ['検査項目 / Control', '対象範囲 / Scope', '状態 / State'],
      rows: [
        ['IDOR / 署名付きURL化', 'CAD・図面ストレージ', '解消済 · Verified'],
        ['管理画面パス分離 + MFA', '社内管理者コンソール', '適用済 · Enforced'],
        ['TLS 1.3 & CSPヘッダ', '公開ポータル全域', 'A+ · Strict'],
      ],
      highlightStatus: '14/14 Resolved',
    },
  },
  {
    slug: 'clinic-patient-intake-ai',
    serviceLine: 'ai-web',
    attribution: {
      ja: 'チームメンバーによる実績',
      en: 'Selected work by our team',
    },
    clientIndustry: { ja: '地域医療グループ（4拠点）', en: 'Regional Healthcare Group (4 Clinics)' },
    title: {
      ja: '個人情報保護に配慮した日本語AI問診・院内マニュアル検索基盤',
      en: 'APPI-aligned Japanese AI intake triage & internal guideline assistant',
    },
    bluePhrase: { ja: '日本語AI', en: 'Japanese AI' },
    summary: {
      ja: '4拠点の受付・看護師向けに、院内規定や診療案内を根拠付きで即座に引き出せる検索基盤と、患者向け事前Web問診を構築しました。',
      en: 'Built a citation-backed internal guideline search for nurses across 4 clinics alongside a mobile-first Japanese patient pre-intake flow.',
    },
    timeframe: { ja: '6週間', en: '6 weeks' },
    role: {
      ja: 'AIワークフロー設計・Web問診UI・API監査設計',
      en: 'AI workflow architecture, intake UI, audit gateway',
    },
    stack: ['Next.js', 'Gemini API', 'pgvector', 'TypeScript'],
    outcomeMetric: {
      value: '600k+',
      label: {
        ja: '年次処理される問診・案内ログ（学習利用ゼロ設定）',
        en: 'Annual intake & triage entries processed with zero model training',
      },
    },
    beforeState: {
      ja: '紙の問診票の手入力と、PDFフォルダを毎回開いて確認する電話対応で受付が逼迫していました。',
      en: 'Paper intake forms required manual transcription and staff searched nested PDF folders during phone calls.',
    },
    afterState: {
      ja: '患者がスマホで入力した内容を構造化要約し、スタッフ画面では参照元マニュアルの該当ページ番号付きで回答を提示。',
      en: 'Patients complete mobile intake ahead of arrival; staff view structured summaries and cited policy snippets in seconds.',
    },
    architectureNotes: [
      {
        ja: 'LLMへ送信する前に氏名・保険証番号を自動マスクする前処理ゲートウェイを実装。',
        en: 'Implemented a pre-processing PII redaction proxy before any text reaches the model API.',
      },
      {
        ja: '医療判断をAIに委ねないよう、定型案内と要約のみに用途を厳格限定。',
        en: 'Strictly scoped outputs to administrative summaries and approved policy citations.',
      },
    ],
    screenPreview: {
      caption: {
        ja: 'スタッフ向け 根拠付き規定検索・問診要約画面',
        en: 'Staff view: cited policy lookup & intake summary',
      },
      tableHeaders: ['トピック / Topic', '参照元規定 / Citation', '確度 / Match'],
      rows: [
        ['検査前の食事制限案内', '内科マニュアル p.14 §3', '規定一致 · Exact'],
        ['紹介状なしの初診手続き', '受付共通規定 v2.4 p.03', '規定一致 · Exact'],
        ['予防接種 予診票確認', '看護部チェック表 #08', '規定一致 · Exact'],
      ],
      highlightStatus: 'PII Masked · Grounded',
    },
  },
  {
    slug: 'specialty-retail-ec-sync',
    serviceLine: 'engineering',
    attribution: {
      ja: 'チームメンバーによる実績',
      en: 'Selected work by our team',
    },
    clientIndustry: { ja: '専門小売・EC（全国12店舗）', en: 'Specialty Retail & E-Commerce (12 Stores)' },
    title: {
      ja: '実店舗POSとEC在庫のリアルタイム同期・高速Webフロント刷新',
      en: 'Real-time POS & e-commerce inventory sync with fast storefront',
    },
    bluePhrase: { ja: 'リアルタイム同期', en: 'Real-time sync' },
    summary: {
      ja: '店頭販売とオンライン注文のタイムラグによる「売り越し」を防ぐため、在庫同期エンジンと軽量な店舗受取Web画面を開発しました。',
      en: 'Eliminated overselling between 12 physical stores and online checkout using an event-driven stock sync service and fast storefront.',
    },
    timeframe: { ja: '8週間', en: '8 weeks' },
    role: {
      ja: '同期API設計・ECフロント刷新・監視導入',
      en: 'Sync API design, storefront rebuild, observability',
    },
    stack: ['Next.js', 'Webhook Queue', 'Redis', 'PostgreSQL'],
    outcomeMetric: {
      value: '< 2s',
      label: {
        ja: 'POS決済からEC在庫反映までの同期遅延（従来15分）',
        en: 'POS-to-web stock propagation latency (down from 15 min)',
      },
    },
    beforeState: {
      ja: '15分ごとのバッチ同期だったため、セール時に店舗とECで同一商品の二重受注が頻発していました。',
      en: '15-minute batch sync caused frequent double-orders during weekend promotions.',
    },
    afterState: {
      ja: 'Webhookキューと冪等ロックにより2秒以内で全拠点在庫を反映し、キャンセル謝罪対応を解消。',
      en: 'Idempotent webhook queue updates stock across all 12 locations under 2 seconds, eliminating stockout cancellations.',
    },
    architectureNotes: [
      {
        ja: 'ネットワーク瞬断時にも取りこぼさない再試行キューと不整合自動検知アラートを構築。',
        en: 'Built dead-letter retry queues and automated reconciliation checks for store network blips.',
      },
      {
        ja: '画像最適化と日本語フォントのサブセット化により、4G回線での表示速度を大幅に改善。',
        en: 'Optimized images and Japanese font subsetting for snappy 4G mobile browsing.',
      },
    ],
    screenPreview: {
      caption: {
        ja: '店舗・EC統合在庫モニタリング',
        en: 'Unified store & online stock monitor',
      },
      tableHeaders: ['SKUコード / SKU', '全店実在庫 / Store', '同期遅延 / Lag'],
      rows: [
        ['MR-402-NVY', '表参道 3 / 京都 5 / EC 8', '0.8s · Locked'],
        ['MR-118-SLV', '渋谷 1 / 大阪 4 / EC 5', '1.1s · Synced'],
        ['MR-905-BLK', '倉庫在庫 24 / 店舗受取可', '0.6s · Synced'],
      ],
      highlightStatus: 'All 12 Stores Live',
    },
  },
];

export function getCaseStudyBySlug(slug: string): CaseStudy | undefined {
  return CASE_STUDIES.find((c) => c.slug === slug);
}
