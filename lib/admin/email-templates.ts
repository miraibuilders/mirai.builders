export interface EmailTemplate {
  id: string;
  category: 'health_check' | 'sales' | 'onboarding' | 'billing' | 'retention';
  categoryLabel: { ja: string; en: string };
  name: { ja: string; en: string };
  description: { ja: string; en: string };
  subject: { ja: string; en: string };
  body: { ja: string; en: string };
  ctaLabel: { ja: string; en: string };
  ctaUrl: string;
}

export interface EmailMergeVars {
  recipientName: string;
  companyName: string;
  domain: string;
  amount: string;
  dueDate: string;
  documentNumber: string;
  grade: string;
  senderName: string;
  bookingUrl: string;
}

export const DEFAULT_EMAIL_VARS: EmailMergeVars = {
  recipientName: '佐藤 健太郎',
  companyName: '株式会社青葉精機製作所',
  domain: 'aoba-seiki.co.jp',
  amount: '¥1,485,000',
  dueDate: '2026-12-31',
  documentNumber: 'INV-2026-0142',
  grade: 'B-',
  senderName: '高橋 健司',
  bookingUrl: 'https://mirailab.jp/contact',
};

export const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: 'health-check-delivery',
    category: 'health_check',
    categoryLabel: { ja: '無料診断', en: 'Health Check' },
    name: {
      ja: '無料Webサイト診断レポート送付',
      en: 'Free Website Health Check Delivery',
    },
    description: {
      ja: '非侵入型スキャン完了後、添付PDFレポートと主要所見3点を丁寧に伝える初回メール。',
      en: 'Delivered with the attached passive scan PDF summarizing overall grade and key findings.',
    },
    subject: {
      ja: '【MIRAI Lab】無料Webサイト診断レポートのご送付（{{domain}} / 総合評価 {{grade}}）',
      en: '[MIRAI Lab] Your passive website health check report ({{domain}} · Grade {{grade}})',
    },
    body: {
      ja: `{{companyName}}
{{recipientName}} 様

お世話になっております。MIRAI Lab の {{senderName}} です。
この度は無料Webサイト診断をご依頼いただき、誠にありがとうございます。

{{domain}} について、公開範囲のみの非侵入型点検を完了いたしました。
詳細な診断レポート（PDF）を本メールに添付しております。

■ 診断サマリー（総合評価：{{grade}}）
1. セキュリティヘッダー（HSTS / CSP）の一部未設定を確認しました
2. モバイル表示時の画像最適化により、初期表示を約1.4秒短縮できる余地があります
3. SSL/TLS証明書およびDNS基本設定は正常に稼働しています

本件に関する営業電話は一切行っておりません。
内容についてご質問や「まずどこから手を付けるべきか」の整理が必要でしたら、そのままご返信いただくか、下記より20分ほどのオンライン相談をお選びください。

今後ともよろしくお願いいたします。

――――――――――――――――――――
{{senderName}} | MIRAI Lab
Engineering · Security · Japanese AI
Email: hello@mirailab.jp | Web: https://mirailab.jp
平日 9:00–21:00 JST（原則4時間以内に一次回答）`,
      en: `Hi {{recipientName}},

Thank you for requesting a passive website health check from MIRAI Lab.

We have finished reviewing the publicly accessible surface of {{domain}}, and your full A4 PDF report is attached to this email.

Summary (Overall Grade: {{grade}}):
1. Security headers (HSTS / CSP) can be hardened with low rollout risk.
2. Mobile payload compression offers an estimated ~1.4s faster initial load.
3. TLS certificate chain and core DNS records are healthy.

We never follow up with unsolicited sales calls. If you would like a quick 20-minute walkthrough to prioritize fixes with our engineer directly, simply reply to this email or pick a slot below.

Best regards,

{{senderName}}
MIRAI Lab — Engineering, Security & Japanese AI
hello@mirailab.jp | Mon–Fri 9:00–21:00 JST`,
    },
    ctaLabel: { ja: '20分のオンライン相談を予約', en: 'Book a 20-min walkthrough' },
    ctaUrl: '{{bookingUrl}}',
  },
  {
    id: 'inquiry-first-reply',
    category: 'sales',
    categoryLabel: { ja: '営業・相談', en: 'Sales' },
    name: {
      ja: '初回お問い合わせ返信・日程調整',
      en: 'Inquiry First Reply & Scheduling',
    },
    description: {
      ja: 'フォーム受信から4時間以内に担当エンジニア本人から返す一次回答テンプレート。',
      en: 'Direct engineer response sent within 4 business hours of receiving a contact request.',
    },
    subject: {
      ja: 'Re: お問い合わせありがとうございます｜MIRAI Lab（担当：{{senderName}}）',
      en: 'Re: Thanks for reaching out to MIRAI Lab',
    },
    body: {
      ja: `{{companyName}}
{{recipientName}} 様

お問い合わせありがとうございます。MIRAI Lab で設計・開発を担当しております {{senderName}} です。
専任営業は置かず、実際の担当エンジニアが初回から直接お話を伺っております。

いただいた内容を拝見しました。{{domain}} の現状を踏まえ、30分ほどオンラインで前提とご要望を整理させていただけますでしょうか。

■ 候補日時（JST）
・明日 10:30 – 11:30
・明後日 14:00 – 16:00
・翌営業日 11:00 – 12:00

ご都合が合わない場合は、ご希望の日時を2〜3つお知らせください。
事前にNDA（秘密保持契約）の締結をご希望の場合も、当方ひな形をお送りいたします。

よろしくお願いいたします。

{{senderName}} | MIRAI Lab`,
      en: `Hi {{recipientName}},

Thank you for contacting MIRAI Lab. I'm {{senderName}}, one of the engineers who would work directly on your system—we don't hand off calls to account managers.

I reviewed your note regarding {{domain}} and would love to spend 30 minutes mapping constraints and priorities.

Suggested times (JST):
• Tomorrow, 10:30 – 11:30
• In two days, 14:00 – 16:00
• Following business day, 11:00 – 12:00

Feel free to suggest alternatives, or let me know if you prefer a mutual NDA beforehand.

Warm regards,
{{senderName}} | MIRAI Lab`,
    },
    ctaLabel: { ja: '日程を確認する', en: 'Share preferred time' },
    ctaUrl: '{{bookingUrl}}',
  },
  {
    id: 'proposal-estimate-send',
    category: 'sales',
    categoryLabel: { ja: '営業・相談', en: 'Sales' },
    name: {
      ja: '御見積書・ご提案書のご送付',
      en: 'Proposal & Estimate Submission',
    },
    description: {
      ja: 'ヒアリング後の正式見積書（{{documentNumber}}）およびSOW提案書を添付送付する文面。',
      en: 'Structured delivery email accompanying an itemized estimate PDF and scope brief.',
    },
    subject: {
      ja: '【MIRAI Lab】御見積書・ご提案書のご送付（{{documentNumber}} / {{companyName}} 様）',
      en: '[MIRAI Lab] Estimate & Scope Proposal ({{documentNumber}})',
    },
    body: {
      ja: `{{companyName}}
{{recipientName}} 様

先日は貴重なお時間をいただき、誠にありがとうございました。
お伺いした要件をもとに、段階移行プランのご提案書および御見積書（{{documentNumber}}）を作成いたしました。

■ 御見積概要
・対象ドメイン／案件：{{domain}} 刷新・セキュリティ改善フェーズ1
・御見積金額（税込）：{{amount}}
・有効期限：{{dueDate}}

まずは業務影響を最小化するスモールスタート構成としております。
スコープの調整やフェーズ分割のご相談も柔軟に承りますので、社内ご検討のうえで気になる点がございましたらお気軽にご連絡ください。

{{senderName}} | MIRAI Lab`,
      en: `Hi {{recipientName}},

Thank you again for the candid walkthrough earlier this week. Attached please find our scope proposal and itemized estimate ({{documentNumber}}) for {{companyName}}.

Overview:
• Scope: {{domain}} — Phase 1 Modernization & Security Hardening
• Estimated total (tax incl.): {{amount}}
• Valid until: {{dueDate}}

We scoped Phase 1 to deliver measurable risk reduction with zero downtime. Happy to adjust phases or walk your leadership team through trade-offs whenever helpful.

Best,
{{senderName}} | MIRAI Lab`,
    },
    ctaLabel: { ja: 'ご不明点を返信する', en: 'Discuss scope options' },
    ctaUrl: '{{bookingUrl}}',
  },
  {
    id: 'proposal-gentle-followup',
    category: 'sales',
    categoryLabel: { ja: '営業・相談', en: 'Sales' },
    name: {
      ja: 'ご提案後の状況確認（穏やかなフォロー）',
      en: 'Calm Proposal Check-in',
    },
    description: {
      ja: '見積提出から5〜7営業日後の、押し付けがましくない進捗確認メール。',
      en: 'Low-pressure check-in sent 5–7 business days after delivering a proposal.',
    },
    subject: {
      ja: 'Re: 御見積書のご確認状況について（{{documentNumber}}）',
      en: 'Quick check-in on proposal {{documentNumber}}',
    },
    body: {
      ja: `{{companyName}}
{{recipientName}} 様

お世話になっております。MIRAI Lab の {{senderName}} です。
先日お送りいたしました御見積書（{{documentNumber}} / {{amount}}）につきまして、その後ご不明点や追加で必要な資料などはございませんでしょうか。

社内ご稟議向けの要約メモや、別予算案（必須改修のみ）の差し替えも可能です。
もし今回は見送り・時期延期となりました場合も、気兼ねなくお知らせください。

よろしくお願いいたします。

{{senderName}} | MIRAI Lab`,
      en: `Hi {{recipientName}},

Just checking in briefly on estimate {{documentNumber}} ({{amount}}) for {{companyName}}.

Let me know if any technical detail needs clarification, or if a trimmed Phase 1A option focusing only on critical security items would be helpful for internal review. No rush either way—if timing has shifted, feel free to say so.

Best,
{{senderName}} | MIRAI Lab`,
    },
    ctaLabel: { ja: '別案を相談する', en: 'Request alternate scope' },
    ctaUrl: '{{bookingUrl}}',
  },
  {
    id: 'kickoff-onboarding',
    category: 'onboarding',
    categoryLabel: { ja: 'オンボーディング', en: 'Onboarding' },
    name: {
      ja: 'ご契約御礼・キックオフのご案内',
      en: 'Project Kickoff & Onboarding Welcome',
    },
    description: {
      ja: '受注決定後、初週の準備事項・連絡チャネル・担当体制を案内するメール。',
      en: 'Welcome message outlining access checklist, shared channel, and week-one milestones.',
    },
    subject: {
      ja: '【MIRAI Lab】ご発注御礼・プロジェクトキックオフのご案内',
      en: 'Welcome to MIRAI Lab — Kickoff & Week 1 Checklist',
    },
    body: {
      ja: `{{companyName}}
{{recipientName}} 様

この度はご発注いただき、誠にありがとうございます。
{{domain}} の安全な前進に向けて、チーム一同しっかりと伴走いたします。

■ キックオフまでにご準備いただきたいもの
1. 共有連絡ツール（Slack Connect / Microsoft Teams / メール）のご希望
2. ステージング環境・リポジトリの閲覧権限（該当箇所のみ）
3. 既存運用における「絶対に止められない時間帯」の共有

初回の定例ミーティングにて、詳細スケジュールと進捗共有ボードをご案内いたします。
改めまして、よろしくお願いいたします。

{{senderName}} | MIRAI Lab`,
      en: `Hi {{recipientName}},

Thank you for partnering with MIRAI Lab—we are excited to get started on {{domain}}.

Before our kickoff session, here is our lightweight checklist:
1. Preferred daily channel (Slack Connect, Teams, or email)
2. Read-only access to staging environment and repository (scoped as discussed)
3. Any business-critical freeze windows we should always respect

During kickoff we will confirm sprint milestones, rollout safeguards, and weekly status cadence.

Best regards,
{{senderName}} | MIRAI Lab`,
    },
    ctaLabel: { ja: 'キックオフ準備を確認', en: 'Review onboarding steps' },
    ctaUrl: '{{bookingUrl}}',
  },
  {
    id: 'invoice-delivery',
    category: 'billing',
    categoryLabel: { ja: '請求・経理', en: 'Billing' },
    name: {
      ja: '適格請求書（インボイス）のご送付',
      en: 'Qualified Invoice Delivery',
    },
    description: {
      ja: '月次・マイルストーン請求時に PDF 請求書を添付する経理標準フォーマット。',
      en: 'Standard billing message referencing invoice number, total, and due date.',
    },
    subject: {
      ja: '【ご請求書】{{documentNumber}} のご送付（{{companyName}} 様 / お支払期日 {{dueDate}}）',
      en: 'Invoice {{documentNumber}} from MIRAI Lab (Due {{dueDate}})',
    },
    body: {
      ja: `{{companyName}}
{{recipientName}} 様（経理ご担当者様）

いつも大変お世話になっております。MIRAI Lab の {{senderName}} です。
当月分の適格請求書（PDF）を添付にてお送りいたします。

■ ご請求内容
・請求書番号：{{documentNumber}}
・ご請求金額（税込）：{{amount}}
・お支払期日：{{dueDate}}

振込先口座および適格請求書発行事業者登録番号は、添付PDF内に記載しております。
ご査収のほど、何卒よろしくお願い申し上げます。

※本メールと行き違いですでにお振込み済みの場合は、ご容赦ください。

{{senderName}} | MIRAI Lab`,
      en: `Hi {{recipientName}},

Please find attached qualified invoice {{documentNumber}} for {{companyName}}.

Summary:
• Invoice No.: {{documentNumber}}
• Amount due (tax incl.): {{amount}}
• Payment due date: {{dueDate}}

Bank transfer instructions and our tax registration number are included on the attached PDF. Please reply if your accounting team requires a PO number update.

Thank you for your business,
{{senderName}} | MIRAI Lab`,
    },
    ctaLabel: { ja: '経理窓口へ連絡', en: 'Contact billing desk' },
    ctaUrl: '{{bookingUrl}}',
  },
  {
    id: 'receipt-confirmation',
    category: 'billing',
    categoryLabel: { ja: '請求・経理', en: 'Billing' },
    name: {
      ja: 'ご入金確認・領収書のご送付',
      en: 'Payment Received & Official Receipt',
    },
    description: {
      ja: '着金確認後、電子領収書PDFを添付して送付するお礼メール。',
      en: 'Confirmation notice sent alongside the official receipt PDF after funds clear.',
    },
    subject: {
      ja: '【領収書】ご入金のお礼と領収書送付（{{documentNumber}} / {{companyName}} 様）',
      en: 'Receipt {{documentNumber}} — Payment received, thank you',
    },
    body: {
      ja: `{{companyName}}
{{recipientName}} 様

お世話になっております。MIRAI Lab の {{senderName}} です。
先ほど下記のご入金を確認いたしました。迅速なご対応、誠にありがとうございます。

■ 受領内容
・領収書番号：{{documentNumber}}
・受領金額（税込）：{{amount}}

電子領収書（PDF）を本メールに添付いたしましたので、電子帳簿保存法に準じてご保管ください。
原本の郵送や宛名・但し書きの修正が必要な場合は、お気軽にお申し付けください。

今後ともよろしくお願いいたします。

{{senderName}} | MIRAI Lab`,
      en: `Hi {{recipientName}},

We have received your payment of {{amount}} for {{companyName}}—thank you!

Your official receipt PDF ({{documentNumber}}) is attached for your accounting records. Let us know if you need any adjustment to the billing entity name or memo line.

Warm regards,
{{senderName}} | MIRAI Lab`,
    },
    ctaLabel: { ja: '領収書の修正を依頼', en: 'Request receipt update' },
    ctaUrl: '{{bookingUrl}}',
  },
  {
    id: 'quarterly-ops-checkin',
    category: 'retention',
    categoryLabel: { ja: '保守・定期報告', en: 'Retention' },
    name: {
      ja: '四半期セキュリティ・稼働定期報告',
      en: 'Quarterly Security & Reliability Check-in',
    },
    description: {
      ja: '保守・納品済みクライアント向けに稼働状況と推奨アップデートを共有する報告メール。',
      en: 'Proactive quarterly summary highlighting uptime, patch hygiene, and upcoming renewals.',
    },
    subject: {
      ja: '【MIRAI Lab】四半期 稼働・セキュリティ定期レポート（{{domain}}）',
      en: '[MIRAI Lab] Quarterly Security & Reliability Review — {{domain}}',
    },
    body: {
      ja: `{{companyName}}
{{recipientName}} 様

お世話になっております。MIRAI Lab の {{senderName}} です。
今四半期の {{domain}} に関する稼働・セキュリティ簡易レポートをお送りいたします。

■ ハイライト
・重大インシデント：0件
・TLS証明書／ドメイン更新：余裕をもって正常管理中
・推奨メンテナンス：依存パッケージの軽微なセキュリティ更新（来月の保守枠で対応予定）

来四半期に向けて、社内でボトルネックになっている手作業や改修したい画面などがございましたら、ぜひお知らせください。

{{senderName}} | MIRAI Lab`,
      en: `Hi {{recipientName}},

Here is your quarterly reliability and security snapshot for {{domain}}.

Highlights:
• Critical incidents: 0
• TLS certificates & DNS hygiene: Healthy, no urgent expirations
• Upcoming maintenance: Minor dependency security patches scheduled for next maintenance window

If new operational bottlenecks or AI workflow ideas have surfaced internally for next quarter, we would be glad to review them together.

Best regards,
{{senderName}} | MIRAI Lab`,
    },
    ctaLabel: { ja: '四半期レビューを予約', en: 'Schedule quarterly review' },
    ctaUrl: '{{bookingUrl}}',
  },
];

export function interpolateTemplate(text: string, vars: EmailMergeVars): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, key: keyof EmailMergeVars) => {
    const val = vars[key];
    return typeof val === 'string' && val.length > 0 ? val : `{{${key}}}`;
  });
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderEmailHtml(
  template: EmailTemplate,
  locale: 'ja' | 'en',
  vars: EmailMergeVars
): string {
  const subject = escapeHtml(interpolateTemplate(template.subject[locale], vars));
  const bodyLines = interpolateTemplate(template.body[locale], vars)
    .split('\n\n')
    .map(
      (para) =>
        `<p style="margin:0 0 16px;font-size:14px;line-height:1.8;color:#1E293B;white-space:pre-line;">${escapeHtml(
          para
        )}</p>`
    )
    .join('\n');
  const ctaLabel = escapeHtml(template.ctaLabel[locale]);
  const ctaUrl = escapeHtml(interpolateTemplate(template.ctaUrl, vars));

  return `<!DOCTYPE html>
<html lang="${locale}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:32px 16px;background-color:#F5F8FD;font-family:'Plus Jakarta Sans','Noto Sans JP',-apple-system,BlinkMacSystemFont,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;margin:0 auto;background:#FFFFFF;border:1px solid #C9D8F5;border-radius:14px;overflow:hidden;">
    <tr>
      <td style="background:linear-gradient(135deg,#030916 0%,#071430 65%,#0D2A6B 100%);padding:26px 32px;border-bottom:2px solid #269AD9;">
        <div style="font-size:13px;font-weight:600;letter-spacing:0.18em;color:#F5F8FD;">MIRAI LAB</div>
        <div style="margin-top:6px;font-size:12px;color:#7FA6FF;">Engineering · Security · Japanese AI</div>
      </td>
    </tr>
    <tr>
      <td style="padding:32px;">
        ${bodyLines}
        <table role="presentation" cellspacing="0" cellpadding="0" style="margin-top:24px;">
          <tr>
            <td style="background:#2A6BFF;border-radius:8px;">
              <a href="${ctaUrl}" style="display:inline-block;padding:12px 22px;font-size:13px;font-weight:600;color:#FFFFFF;text-decoration:none;">${ctaLabel} →</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="background:#F8FAFE;border-top:1px solid #E2EBF8;padding:18px 32px;font-size:11px;color:#5B6B86;line-height:1.6;">
        MIRAI Lab · Shibuya-ku, Tokyo · hello@mirailab.jp<br />
        ${locale === 'ja' ? '本メールにお心当たりのない場合は、お手数ですが破棄してください。' : 'If you received this email in error, please disregard it.'}
      </td>
    </tr>
  </table>
</body>
</html>`;
}
