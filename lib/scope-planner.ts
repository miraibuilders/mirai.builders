import type { LocalizedText as BilingualText } from './i18n/types';

export type ScopeDiscipline = 'engineering' | 'security' | 'ai-web';
export type SystemState = 'legacy' | 'cms' | 'webapp' | 'docs';
export type EngagementPace = 'standard' | 'focused';

export interface ScopeInput {
  discipline: ScopeDiscipline;
  state: SystemState;
  pace: EngagementPace;
}

export interface ScopeStage {
  index: string;
  title: BilingualText;
  weeksLabel: BilingualText;
  sharePercent: number;
  ownerDesk: BilingualText;
  deliverable: BilingualText;
}

export interface ScopePlan {
  totalWeeksLabel: BilingualText;
  contactTopic: string;
  contactHref: string;
  headline: BilingualText;
  handoffNote: BilingualText;
  firstDeliverable: BilingualText;
  stages: readonly ScopeStage[];
}

interface DisciplineBlueprint {
  baseWeeks: [number, number, number, number];
  contactTopic: string;
  headline: BilingualText;
  handoffNote: BilingualText;
  firstDeliverable: BilingualText;
  stageDeliverables: [BilingualText, BilingualText, BilingualText, BilingualText];
}

const BLUEPRINTS: Record<ScopeDiscipline, DisciplineBlueprint> = {
  engineering: {
    baseWeeks: [1, 2, 5, 2],
    contactTopic: 'engineering',
    headline: {
      ja: '業務を止めずに段階移行する現実的な工程',
      en: 'A phased modernization track without stopping operations',
    },
    handoffNote: {
      ja: '東京で業務要件を確定し、ベルリンで検証レビュー、オースティンで日本の深夜帯に切替リハーサルを行います。',
      en: 'Tokyo confirms business workflows, Berlin reviews test gates, and Austin supervises overnight cutover rehearsals in JST.',
    },
    firstDeliverable: {
      ja: '現行構成図・ボトルネック一覧・段階移行案（PDF・日本語）',
      en: 'Current architecture map, bottleneck register, and phased plan',
    },
    stageDeliverables: [
      {
        ja: '現行ソース・DB依存関係の棚卸しとリスク整理',
        en: 'Source, schema, and dependency inventory with risk register',
      },
      {
        ja: '並行稼働を前提とした分割移行設計・見積確定',
        en: 'Parallel-run migration blueprint and fixed scope estimate',
      },
      {
        ja: 'Next.js / TypeScript 実装・自動テスト・データ検証',
        en: 'Next.js / TypeScript build, automated tests, and data checks',
      },
      {
        ja: '深夜帯切替・ロールバック確認・社内運用引き継ぎ',
        en: 'Overnight cutover, rollback drill, and Japanese handover docs',
      },
    ],
  },
  security: {
    baseWeeks: [1, 1, 2, 1],
    contactTopic: 'security',
    headline: {
      ja: '優先度の高い穴から順に塞ぐ、説明可能な診断と改修',
      en: 'Prioritized vulnerability review and direct remediation',
    },
    handoffNote: {
      ja: '東京で対象範囲と業務影響を整理し、ベルリンのセキュリティ責任者がコード・設定の両面を精査します。',
      en: 'Tokyo aligns scope and operational impact; Berlin leads code and infrastructure hardening across the evening overlap.',
    },
    firstDeliverable: {
      ja: '優先度付き指摘レポート（経営層向け要約＋開発者向け再現手順）',
      en: 'Prioritized findings report with executive summary and repro steps',
    },
    stageDeliverables: [
      {
        ja: '公開面・認証・TLS・権限設計の棚卸し診断',
        en: 'External surface, auth, TLS, and access-control audit',
      },
      {
        ja: '重大度と業務影響に基づく改修順序の合意',
        en: 'Remediation sequence ranked by severity and business impact',
      },
      {
        ja: 'MFA導入・依存関係更新・ヘッダ/APPI設定の実装',
        en: 'MFA rollout, dependency patching, headers, and APPI controls',
      },
      {
        ja: '再検証レポート発行と継続監視・運用ガイド整備',
        en: 'Re-test verification report and lightweight monitoring runbook',
      },
    ],
  },
  'ai-web': {
    baseWeeks: [1, 1, 3, 1],
    contactTopic: 'ai-web',
    headline: {
      ja: '社内資料を根拠に答える、小さく試して育てる導入工程',
      en: 'Grounded AI and web delivery, starting with a contained pilot',
    },
    handoffNote: {
      ja: '東京で実務の質問例を集め、オースティンと連携して日本語精度と引用表示を日次で調整します。',
      en: 'Tokyo collects real staff queries; Austin iterates on Japanese retrieval quality and citation checks daily.',
    },
    firstDeliverable: {
      ja: '実データ50件での試験プロトタイプと権限境界案',
      en: 'Working prototype on 50 sample records with permission boundaries',
    },
    stageDeliverables: [
      {
        ja: '対象資料・問い合わせログの整理と権限制約の確認',
        en: 'Document set review, query sampling, and access boundary check',
      },
      {
        ja: '根拠引用ルール・誤回答ガード・評価基準の設計',
        en: 'Citation policy, refusal guardrails, and accuracy rubric',
      },
      {
        ja: '管理画面・検索パイプライン・Web/Slack連携の実装',
        en: 'Admin UI, retrieval pipeline, and web or Slack integration',
      },
      {
        ja: '現場テスト・プロンプト/索引調整・運用権限の移管',
        en: 'Team pilot, retrieval tuning, and operational handover',
      },
    ],
  },
};

const STATE_MODIFIER: Record<SystemState, number> = {
  legacy: 1.25,
  cms: 0.9,
  webapp: 1.0,
  docs: 0.95,
};

const PACE_MODIFIER: Record<EngagementPace, number> = {
  standard: 1.0,
  focused: 0.8,
};

const STAGE_TITLES: readonly BilingualText[] = [
  { ja: '現状把握', en: 'Audit' },
  { ja: '設計・合意', en: 'Blueprint' },
  { ja: '実装・検証', en: 'Build' },
  { ja: '公開・引継', en: 'Handover' },
];

const STAGE_OWNERS: readonly BilingualText[] = [
  { ja: '東京 · ベルリン', en: 'Tokyo · Berlin' },
  { ja: '東京', en: 'Tokyo' },
  { ja: '全3拠点リレー', en: '3-Hub Relay' },
  { ja: 'オースティン · 東京', en: 'Austin · Tokyo' },
];

function formatRange(weeks: number, locale: 'ja' | 'en'): string {
  const rounded = Math.max(1, Math.round(weeks));
  if (rounded === 1) {
    return locale === 'ja' ? '約1週間' : '~1 wk';
  }
  return locale === 'ja' ? `約${rounded}週間` : `~${rounded} wks`;
}

export function buildScopePlan(input: ScopeInput): ScopePlan {
  const blueprint = BLUEPRINTS[input.discipline];
  const factor = STATE_MODIFIER[input.state] * PACE_MODIFIER[input.pace];
  const durations = blueprint.baseWeeks.map((base, idx) =>
    idx === 0 ? 1 : Math.max(1, Math.round(base * factor))
  );
  const total = durations.reduce((sum, w) => sum + w, 0);
  const upper = total + Math.max(1, Math.round(total * 0.2));

  const stages: ScopeStage[] = durations.map((weeks, idx) => ({
    index: `0${idx + 1}`,
    title: STAGE_TITLES[idx],
    weeksLabel: {
      ja: formatRange(weeks, 'ja'),
      en: formatRange(weeks, 'en'),
    },
    sharePercent: Math.round((weeks / total) * 100),
    ownerDesk: STAGE_OWNERS[idx],
    deliverable: blueprint.stageDeliverables[idx],
  }));

  return {
    totalWeeksLabel: {
      ja: `${total}〜${upper}週間（目安）`,
      en: `${total}–${upper} weeks (typical)`,
    },
    contactTopic: blueprint.contactTopic,
    contactHref: `/contact?topic=${blueprint.contactTopic}&state=${input.state}`,
    headline: blueprint.headline,
    handoffNote: blueprint.handoffNote,
    firstDeliverable: blueprint.firstDeliverable,
    stages,
  };
}
