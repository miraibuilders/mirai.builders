import type { LocalizedText } from '../i18n/types';

export interface FaqItem {
  id: string;
  question: LocalizedText;
  answer: LocalizedText;
}

export const HOME_FAQS: FaqItem[] = [
  {
    id: 'foreign-team-japanese',
    question: {
      ja: '海外メンバーを含む少人数チームとのことですが、日本語でのやり取りや契約に支障はありませんか？',
      en: 'Your team spans Japan and overseas—will daily communication and contracts be handled smoothly in Japanese?',
    },
    answer: {
      ja: 'はい、ご安心ください。日本側代表の高橋が要件定義・定例連絡・契約窓口を一貫して日本語で担当します。仕様書や運用手順書も日本語で納品し、お支払いも日本国内の銀行振込（請求書払い）に対応しています。',
      en: 'Yes. Tokyo-based co-founder Kenji leads all client meetings, specifications, documentation, and contracts directly in native Japanese, with standard Japanese corporate invoicing.',
    },
  },
  {
    id: 'small-scale-and-legacy',
    question: {
      ja: '設計書が残っていない古いシステムでも相談できますか？',
      en: 'Can you work with an aging system that has no documentation left?',
    },
    answer: {
      ja: '可能です。中小企業のシステム刷新では、仕様書がない・前任者が退職しているケースがほとんどです。まずは無料Webサイト診断やソースコード調査（Audit）で現状を整理するところから始めます。',
      en: 'Yes—most SMB systems we inherit lack documentation. We begin with a calm code and infrastructure audit to map dependencies before recommending any changes.',
    },
  },
  {
    id: 'pricing-and-scope',
    question: {
      ja: '費用感や見積りはどのように決まりますか？',
      en: 'How are project scope and pricing determined?',
    },
    answer: {
      ja: '初期調査（Audit）の段階で、優先して直すべき項目と段階的な実施範囲を切り分け、固定範囲ごとのお見積りを提示します。最初から大規模な一括契約をお願いすることはありません。',
      en: 'After an initial audit, we break work into clear, fixed-scope phases prioritized by risk and business impact—never locking you into an opaque multi-year contract upfront.',
    },
  },
  {
    id: 'health-check-safety',
    question: {
      ja: '無料Webサイト診断ではどのようなチェックを行いますか？サイトに影響は出ませんか？',
      en: 'What does the free website health check inspect, and is it safe for our live site?',
    },
    answer: {
      ja: '公開されている範囲のみを対象とした非侵入型（パッシブ）チェックです。SSL/TLS設定、CMS・フレームワークの公開バージョン、表示速度、モバイル対応、管理画面パスの露出有無などを確認し、負荷や停止を起こすことなく結果をメールでお届けします。',
      en: 'It is strictly passive and non-intrusive—checking TLS/SSL, exposed CMS versions, speed, mobile readiness, and public admin paths without touching or stressing your server.',
    },
  },
  {
    id: 'nda-security',
    question: {
      ja: '相談前に秘密保持契約（NDA）を締結できますか？',
      en: 'Can we sign a mutual NDA before sharing code or internal details?',
    },
    answer: {
      ja: 'はい、初回ヒアリング前でも日本語の秘密保持契約（NDA）を締結いたします。お問い合わせフォームにてその旨をお知らせください。',
      en: 'Yes. We happily execute a bilingual or Japanese NDA prior to reviewing any source code, architecture, or business data.',
    },
  },
];
