import type { AdminWorkspaceState } from './types';

export const INITIAL_ISSUER = {
  issuerName: 'MIRAI Lab',
  issuerAddress: 'Tokyo, Japan',
  issuerEmail: 'contact@mirai.builders',
  issuerPhone: '',
  registrationNumber: '',
  bankInfo: '',
};

export function createInitialAdminState(): AdminWorkspaceState {
  return {
    leads: [],
    scans: [],
    contactRequests: [],
    documents: [],
    posts: [],
    authors: [],
    media: [],
    siteSettings: {
      phone: '',
      email: 'contact@mirai.builders',
      addressJa: '',
      addressEn: '',
      heroHeadlineJa: '今のシステムを、未来へ。',
      heroSubheadlineJa:
        '老朽化した基幹システムの段階刷新から、脆弱性診断と改修、実務に定着する日本語AIの実装まで。',
      heroCtaJa: '無料で診断',
      heroImageUrl: '',
      heroImageAltJa: 'MIRAI Lab',
      offerNameJa: '無料Webサイト診断（非侵入型）',
      offerDescriptionJa:
        'SSL設定・CMSバージョン・表示速度・管理画面露出を公開範囲のみで点検し、レポートでお届けします。',
      offerPrice: '¥0',
      authorNameJa: 'MIRAI Lab',
      authorBioJa: '',
      footerCopyrightJa: '© 2026 MIRAI Lab. All rights reserved.',
      heroHeadlineEn: "Today's systems, ready for what comes next.",
      heroSubheadlineEn:
        'From zero-downtime legacy modernization to direct security patching and grounded Japanese AI.',
      heroCtaEn: 'Run check',
      heroImageAltEn: 'MIRAI Lab',
      offerNameEn: 'Free Passive Website Health Check',
      offerDescriptionEn:
        'Checks TLS, exposed paths, CMS version, and mobile speed—delivered as a clear report.',
      authorNameEn: 'MIRAI Lab',
      authorBioEn: '',
      footerCopyrightEn: '© 2026 MIRAI Lab. All rights reserved.',
      pricingTiers: [],
      caseStudies: [],
    },
    dncEntries: [],
  };
}
