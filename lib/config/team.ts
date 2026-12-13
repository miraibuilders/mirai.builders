import type { LocalizedText } from '../i18n/types';

export interface TeamMemberConfig {
  id: string;
  name: LocalizedText;
  role: LocalizedText;
  city: LocalizedText;
  timezoneLabel: 'JST' | 'CET' | 'CST';
  ianaTimezone: string;
  utcOffsetHours: number;
  workStartHour: number;
  workEndHour: number;
  languages: LocalizedText[];
  bio: LocalizedText;
  portraitSrc: string;
  cursorColor: string;
  /** Normalized horizontal position along the Follow-the-Sun horizon [0..1] */
  horizonPosition: number;
}

export const RESPONSE_COMMITMENT: LocalizedText = {
  ja: '対応時間: 平日 9:00–21:00 JST（原則4時間以内に一次回答）',
  en: 'Coverage: Mon–Fri 9:00–21:00 JST · Initial response within 4 hours',
};

export const PROOF_FACTS: {
  id: string;
  value: string;
  label: LocalizedText;
  detail: LocalizedText;
}[] = [
  {
    id: 'languages',
    value: '7',
    label: { ja: '対応言語（チーム計）', en: 'Working languages' },
    detail: {
      ja: '日本語・英語・ドイツ語・フランス語・中国語・ウクライナ語・スペイン語',
      en: 'Japanese, English, German, French, Mandarin, Ukrainian, Spanish',
    },
  },
  {
    id: 'response',
    value: '< 4h',
    label: { ja: '一次回答の目安（平日）', en: 'Direct engineer response' },
    detail: {
      ja: '営業担当を挟まず、設計と実装を担うシニアメンバーが日本語・英語で直接回答します',
      en: 'No sales middlemen—senior engineers reply directly in Japanese or English within 4 business hours',
    },
  },
  {
    id: 'records',
    value: '1.8M+',
    label: { ja: '稼働システム処理レコード', en: 'Records in production' },
    detail: {
      ja: 'メンバーが設計・保守を担う基幹・業務Webシステムの累計処理規模',
      en: 'Production records actively handled by systems architected by our team',
    },
  },
];

export const TEAM_MEMBERS: TeamMemberConfig[] = [
  {
    id: 'kenji',
    name: { ja: '高橋 健二', en: 'Kenji Takahashi' },
    role: {
      ja: '共同創業者・システムアーキテクト',
      en: 'Co-founder & Principal Systems Architect',
    },
    city: { ja: '東京', en: 'Tokyo' },
    timezoneLabel: 'JST',
    ianaTimezone: 'Asia/Tokyo',
    utcOffsetHours: 9,
    workStartHour: 9,
    workEndHour: 19,
    languages: [
      { ja: '日本語（母語）', en: 'Japanese (Native)' },
      { ja: '英語', en: 'English' },
      { ja: '中国語', en: 'Mandarin' },
    ],
    bio: {
      ja: '東京を拠点に、中小企業の基幹システム刷新と要件定義の窓口を担当。技術的な背景を平易な日本語で整理し、止まらない移行計画を設計します。',
      en: 'Based in Tokyo, leading architecture and client communication in plain Japanese so aging business systems migrate without disruption.',
    },
    portraitSrc: '/images/team/kenji.jpg',
    cursorColor: '#2A6BFF',
    horizonPosition: 0.18,
  },
  {
    id: 'elena',
    name: { ja: 'エレナ・フォーゲル', en: 'Elena Vogel' },
    role: {
      ja: '共同創業者・セキュリティリード',
      en: 'Co-founder & Security Engineering Lead',
    },
    city: { ja: 'ベルリン', en: 'Berlin' },
    timezoneLabel: 'CET',
    ianaTimezone: 'Europe/Berlin',
    utcOffsetHours: 1,
    workStartHour: 9,
    workEndHour: 18,
    languages: [
      { ja: 'ドイツ語', en: 'German' },
      { ja: '英語', en: 'English' },
      { ja: 'ウクライナ語', en: 'Ukrainian' },
      { ja: '日本語（日常）', en: 'Japanese (Conversational)' },
    ],
    bio: {
      ja: '欧州の金融・産業向けセキュリティ監査を経て参画。脆弱性診断、認証基盤の強化、日本の個人情報保護法に沿った運用設計を統括します。',
      en: 'Former European financial security auditor overseeing vulnerability audits, zero-trust hardening, and APPI-aligned data protection.',
    },
    portraitSrc: '/images/team/elena.jpg',
    cursorColor: '#269AD9',
    horizonPosition: 0.52,
  },
  {
    id: 'david',
    name: { ja: 'デビッド・チェン', en: 'David Chen' },
    role: {
      ja: 'AI・Webプラットフォームリード',
      en: 'AI & Web Platform Lead',
    },
    city: { ja: 'オースティン', en: 'Austin' },
    timezoneLabel: 'CST',
    ianaTimezone: 'America/Chicago',
    utcOffsetHours: -6,
    workStartHour: 8,
    workEndHour: 18,
    languages: [
      { ja: '英語', en: 'English' },
      { ja: 'フランス語', en: 'French' },
      { ja: 'スペイン語', en: 'Spanish' },
      { ja: '中国語', en: 'Mandarin' },
    ],
    bio: {
      ja: 'Next.jsによる高速なWeb基盤と、社内文書に基づく堅実な日本語AIワークフローの実装を担当。夜間保守の引き継ぎも担います。',
      en: 'Leads Next.js web platforms and grounded Japanese AI workflows, covering overnight production monitoring and deployment handoffs.',
    },
    portraitSrc: '/images/team/david.jpg',
    cursorColor: '#7FA6FF',
    horizonPosition: 0.84,
  },
];
