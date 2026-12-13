import type { BilingualText } from './types';

export type LocaleCode = 'ja' | 'en';

export function pickI18n(text: BilingualText, locale: LocaleCode): string {
  return locale === 'ja' ? text.ja : text.en;
}

export const LEADBOT_COPY = {
  brandTitle: { ja: 'Lead Bot 運用コンソール', en: 'Lead Bot Operations' },
  countryLabel: { ja: '対象国', en: 'Active country' },
  killSwitchBanner: {
    ja: 'グローバル緊急停止（Kill Switch）が有効です。新規送信および自動シーケンスはすべて停止されています。',
    en: 'Global kill switch is active. All outbound sending and automated sequences are paused.',
  },
  emailBlockedBanner: {
    ja: '法務レビューが完了するまでメール送信はブロックされます。',
    en: 'Email blocked until legal review',
  },
  overviewTitle: { ja: 'Lead Bot 概要', en: 'Lead Bot overview' },
  overviewDesc: {
    ja: '国別コンプライアンス準備状況、キュー件数、送信ゲート状態を一覧します。',
    en: 'Country compliance readiness, queue backlogs, and outbound safety gates.',
  },
  readinessTitle: { ja: '稼働チェックリスト', en: 'Readiness checklist' },
  discoveryTitle: { ja: '探索キュー', en: 'Discovery queue' },
  discoveryDesc: {
    ja: '公的レジストリ・CSV取り込み実行履歴と新規検出企業。',
    en: 'Registry discovery runs, CSV imports, and newly captured prospects.',
  },
  reviewTitle: { ja: 'レビュー＆承認キュー', en: 'Review & confirm queue' },
  reviewDesc: {
    ja: 'レーン → ティア → ソート順で優先表示。Cキーで即座にCRMへ確定できます。',
    en: 'Sorted by lane → tier → sort key. Press C on the active card to confirm into CRM.',
  },
  campaignsTitle: { ja: 'キャンペーン一覧', en: 'Campaigns' },
  campaignsDesc: {
    ja: 'プリフライト検証・差し込みトークン・オプトアウトリンクを備えた多段階アウトリーチ。',
    en: 'Multi-step outreach sequences with legal pre-flight gates and mandatory opt-out footers.',
  },
  sendsTitle: { ja: '送信ログ & 承認', en: 'Send log & approvals' },
  sendsDesc: {
    ja: '人間による承認、ゲート判定JSON、.emlソース、郵便送付記録を監査します。',
    en: 'Audit human approvals, gate decision JSON, raw .eml headers, and postal dispatches.',
  },
  sourcesTitle: { ja: 'データソース健全性', en: 'Source health' },
  sourcesDesc: {
    ja: '利用規約承認、サーキットブレーカー、7日間成功率、カバレッジ検証を管理します。',
    en: 'Manage terms snapshots, circuit breakers, 7-day success rates, and regional coverage probes.',
  },
  settingsTitle: { ja: 'Lead Bot 設定 & ガバナンス', en: 'Lead Bot settings & governance' },
  settingsDesc: {
    ja: '国別法務ゲート、スコアリング設定バージョニング、DNC管理、プライバシー請求対応。',
    en: 'Country legal gates, scoring config versioning, DNC suppression, and 14-day privacy SLAs.',
  },
  readOnlyWarning: {
    ja: '閲覧専用ロールのため変更操作は無効です。',
    en: 'Viewer role is read-only. Switch to Editor or Admin to mutate records.',
  },
  adminOnlyHint: {
    ja: 'この操作には管理者（Admin）権限が必要です。',
    en: 'Admin privileges required for this action.',
  },
} as const satisfies Record<string, BilingualText>;
