'use client';

import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import type { CompanyDocument, DocumentType } from '@/lib/admin/types';
import { calculateDocumentTotals, formatJpy } from '@/lib/admin/math';

const DOC_TITLES: Record<DocumentType, { ja: string; en: string; totalJa: string; totalEn: string }> = {
  invoice: {
    ja: '適格請求書',
    en: 'QUALIFIED INVOICE',
    totalJa: 'ご請求金額（税込）',
    totalEn: 'Total Amount Due (Tax Incl.)',
  },
  estimate: {
    ja: '御見積書',
    en: 'ESTIMATE / QUOTATION',
    totalJa: '御見積金額（税込）',
    totalEn: 'Estimated Total (Tax Incl.)',
  },
  receipt: {
    ja: '領収書',
    en: 'OFFICIAL RECEIPT',
    totalJa: '領収金額（税込）',
    totalEn: 'Amount Received (Tax Incl.)',
  },
  proposal: {
    ja: '業務委託ご提案書',
    en: 'SCOPE PROPOSAL & SOW',
    totalJa: 'ご提案総額（税込）',
    totalEn: 'Proposed Investment (Tax Incl.)',
  },
  delivery_slip: {
    ja: '納品書',
    en: 'DELIVERY SLIP',
    totalJa: '納品合計金額（税込）',
    totalEn: 'Delivered Total (Tax Incl.)',
  },
  health_check: {
    ja: '無料Webサイト診断レポート',
    en: 'WEBSITE HEALTH CHECK REPORT',
    totalJa: '総合スコア',
    totalEn: 'Overall Score',
  },
};

export function PdfDocumentSheet({
  doc,
  localeOverride,
}: {
  doc: CompanyDocument;
  localeOverride?: 'ja' | 'en';
}) {
  const lang = localeOverride ?? doc.locale;
  const meta = DOC_TITLES[doc.type];
  const totals = calculateDocumentTotals(doc.items);
  const isDawn = doc.templateVariant === 'modern_dawn';
  const isClassic = doc.templateVariant === 'classic_jp';

  const gradeColor = (grade: string) => {
    if (grade.startsWith('A')) return 'text-emerald-300 border-emerald-400/50 bg-emerald-500/15';
    if (grade.startsWith('B')) return 'text-[#7FA6FF] border-[#269AD9]/60 bg-[#2A6BFF]/20';
    if (grade.startsWith('C')) return 'text-amber-300 border-amber-400/50 bg-amber-500/15';
    return 'text-rose-300 border-rose-400/50 bg-rose-500/15';
  };

  if (doc.type === 'health_check' && doc.healthCheck) {
    const hc = doc.healthCheck;
    return (
      <article className="mirai-pdf-sheet w-full max-w-[794px] mx-auto bg-white text-[#0A1530] border border-[#C9D8F5] rounded-xl shadow-[0_18px_50px_-24px_rgba(3,9,22,0.28)] overflow-hidden text-[12px] leading-relaxed">
        {/* Executive Dawn Cover Header */}
        <div
          className="px-8 py-7 text-white relative overflow-hidden"
          style={{
            background:
              'linear-gradient(135deg, #030916 0%, #071430 62%, #0D2A6B 100%)',
            borderBottom: '3px solid #269AD9',
          }}
        >
          <div className="flex items-start justify-between gap-6">
            <div className="space-y-1.5">
              <p className="text-[10px] font-semibold tracking-[0.22em] uppercase text-[#7FA6FF]">
                MIRAI LAB · PASSIVE SECURITY &amp; WEB ASSESSMENT
              </p>
              <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
                {lang === 'ja' ? meta.ja : meta.en}
              </h1>
              <p className="text-xs font-mono-code text-[#CFE0FA]">{hc.targetUrl}</p>
            </div>
            <div
              className={`shrink-0 w-20 h-20 rounded-2xl border-2 flex flex-col items-center justify-center ${gradeColor(
                hc.overallGrade
              )}`}
            >
              <span className="font-display text-3xl font-bold leading-none">
                {hc.overallGrade}
              </span>
              <span className="mt-1 font-mono-code text-[10px] opacity-90">
                {hc.overallScore} / 100
              </span>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-white/15 grid grid-cols-3 gap-4 text-[11px] text-[#B4C4DE]">
            <div>
              <span className="block text-[9px] uppercase tracking-wider text-[#7FA6FF]">
                {lang === 'ja' ? '対象企業様' : 'Prepared for'}
              </span>
              <span className="font-semibold text-white">{doc.partnerName}</span>
            </div>
            <div>
              <span className="block text-[9px] uppercase tracking-wider text-[#7FA6FF]">
                {lang === 'ja' ? '点検日時' : 'Scanned at'}
              </span>
              <span className="font-mono-code text-white">{hc.scannedAt}</span>
            </div>
            <div className="text-right">
              <span className="block text-[9px] uppercase tracking-wider text-[#7FA6FF]">
                {lang === 'ja' ? 'レポート番号' : 'Report ID'}
              </span>
              <span className="font-mono-code text-white">{doc.invoiceNumber}</span>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-8 space-y-6">
          {/* Executive Summary */}
          <section className="rounded-xl bg-[#F5F8FD] border border-[#D4E0F5] p-4">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#1F55D6] mb-1.5">
              {lang === 'ja' ? '総評（エグゼクティブサマリー）' : 'Executive Summary'}
            </h2>
            <p className="text-xs text-[#1B2B4B] leading-[1.75]">
              {lang === 'ja' ? hc.executiveSummaryJa : hc.executiveSummary}
            </p>
          </section>

          {/* 5-Axis Category Score Bars */}
          <section>
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5B6B86] mb-3">
              {lang === 'ja' ? '領域別スコア' : 'Category Breakdown'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {hc.categoryScores.map((cat) => (
                <div
                  key={cat.label}
                  className="rounded-lg border border-[#DCE6F7] bg-white p-3 space-y-1.5"
                >
                  <p className="text-[10px] font-medium text-[#5B6B86] truncate">
                    {lang === 'ja' ? cat.labelJa : cat.label}
                  </p>
                  <p className="font-display text-xl font-semibold text-[#0A1530] tabular-nums">
                    {cat.score}
                  </p>
                  <div className="h-1.5 w-full rounded-full bg-[#EAF1FC] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        cat.score >= 80
                          ? 'bg-emerald-500'
                          : cat.score >= 60
                            ? 'bg-[#2A6BFF]'
                            : 'bg-amber-500'
                      }`}
                      style={{ width: `${cat.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Findings Matrix */}
          <section>
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5B6B86] mb-2.5">
              {lang === 'ja' ? '検出項目と推奨アクション' : 'Key Findings & Recommendations'}
            </h2>
            <table className="w-full border-collapse border border-[#D4E0F5] text-[11px]">
              <thead>
                <tr className="bg-[#F5F8FD] border-b border-[#D4E0F5] text-left text-[10px] uppercase tracking-wider text-[#4C5E7D]">
                  <th className="px-3 py-2 w-20">{lang === 'ja' ? '判定' : 'Status'}</th>
                  <th className="px-3 py-2">{lang === 'ja' ? '確認項目・所見' : 'Finding'}</th>
                  <th className="px-3 py-2">{lang === 'ja' ? '推奨対応' : 'Recommendation'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EEFB]">
                {hc.findings.map((f, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2.5 align-top whitespace-nowrap">
                      {f.status === 'critical' ? (
                        <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          Critical
                        </span>
                      ) : f.status === 'warning' ? (
                        <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                          Warning
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Pass
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 align-top">
                      <p className="font-semibold text-[#0A1530]">
                        [{f.category}] {f.item}
                      </p>
                      <p className="text-[#5B6B86] mt-0.5">{f.detail}</p>
                    </td>
                    <td className="px-3 py-2.5 align-top text-[#1B2B4B]">{f.recommendation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* 30-Day Roadmap */}
          <section>
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#5B6B86] mb-2.5">
              {lang === 'ja' ? '推奨改善ロードマップ（30日プラン）' : 'Recommended 30-Day Roadmap'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {hc.roadmap.map((step) => (
                <div
                  key={step.phase}
                  className="rounded-lg border border-[#D4E0F5] bg-[#F8FAFE] p-3"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-semibold text-[#1F55D6]">
                    <span>{step.phase}</span>
                    <span className="font-mono-code text-[#5B6B86]">{step.effort}</span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#1B2B4B]">{step.action}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Scope Disclaimer & Footer */}
          <footer className="pt-4 border-t border-[#DCE6F7] flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-[10px] text-[#5B6B86]">
            <p className="max-w-md">{doc.notes}</p>
            <div className="text-right shrink-0">
              <p className="font-semibold text-[#0A1530]">{doc.issuerName}</p>
              <p>{doc.issuerEmail} · {doc.issuerPhone}</p>
            </div>
          </footer>
        </div>
      </article>
    );
  }

  return (
    <article className="mirai-pdf-sheet w-full max-w-[794px] mx-auto bg-white text-[#0A1530] border border-[#C9D8F5] rounded-xl shadow-[0_18px_50px_-24px_rgba(3,9,22,0.28)] overflow-hidden text-[12px] leading-relaxed">
      {/* Top Accent Bar */}
      <div
        className={`h-2 w-full ${
          isDawn
            ? 'bg-gradient-to-r from-[#030916] via-[#2A6BFF] to-[#269AD9]'
            : isClassic
              ? 'bg-[#0A1530]'
              : 'bg-[#DCE6F7]'
        }`}
      />

      <div className="p-8 sm:p-10 space-y-7">
        {/* Title & Metadata */}
        <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b-2 border-[#0A1530]">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.2em] uppercase text-[#2A6BFF]">
              {lang === 'ja' ? meta.en : 'MIRAI LAB · OFFICIAL DOCUMENT'}
            </p>
            <h1 className="font-display text-2xl sm:text-[1.75rem] font-semibold tracking-wider text-[#0A1530] mt-0.5">
              {lang === 'ja' ? meta.ja : meta.en}
            </h1>
          </div>
          <dl className="text-[11px] font-mono-code space-y-1 sm:text-right text-[#3B4E6E]">
            <div>
              <dt className="inline text-[#7A8BA8] mr-2">No.</dt>
              <dd className="inline font-semibold text-[#0A1530]">{doc.invoiceNumber}</dd>
            </div>
            <div>
              <dt className="inline text-[#7A8BA8] mr-2">
                {lang === 'ja' ? '発行日' : 'Issued'}
              </dt>
              <dd className="inline">{doc.issueDate}</dd>
            </div>
            {doc.type !== 'receipt' && doc.dueDate && (
              <div>
                <dt className="inline text-[#7A8BA8] mr-2">
                  {doc.type === 'estimate'
                    ? lang === 'ja'
                      ? '有効期限'
                      : 'Valid until'
                    : doc.type === 'delivery_slip'
                      ? lang === 'ja'
                        ? '検収期限'
                        : 'Acceptance'
                      : lang === 'ja'
                        ? 'お支払期日'
                        : 'Due date'}
                </dt>
                <dd className="inline font-semibold text-[#0A1530]">{doc.dueDate}</dd>
              </div>
            )}
            {doc.transactionDate && doc.type === 'invoice' && (
              <div>
                <dt className="inline text-[#7A8BA8] mr-2">
                  {lang === 'ja' ? '取引日' : 'Txn date'}
                </dt>
                <dd className="inline">{doc.transactionDate}</dd>
              </div>
            )}
          </dl>
        </header>

        {/* Recipient & Issuer Columns */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
          <div className="sm:col-span-7 space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#7A8BA8]">
              {lang === 'ja' ? '宛先' : 'Bill to'}
            </p>
            <p className="text-base font-semibold text-[#0A1530] pb-1 border-b border-[#C9D8F5]">
              {doc.partnerName}
              {lang === 'ja' && <span className="ml-2 text-sm font-normal">御中</span>}
            </p>
            {doc.partnerAddress && (
              <p className="text-[11px] text-[#4C5E7D]">{doc.partnerAddress}</p>
            )}
            {doc.partnerContact && (
              <p className="text-[11px] text-[#3B4E6E]">{doc.partnerContact}</p>
            )}
            {doc.subject && (
              <div className="pt-3 text-xs">
                <span className="text-[#5B6B86] mr-2">
                  {lang === 'ja' ? '件名：' : 'Subject: '}
                </span>
                <span className="font-semibold text-[#0A1530]">{doc.subject}</span>
              </div>
            )}
          </div>

          <div className="sm:col-span-5 relative sm:text-right text-[11px] text-[#3B4E6E] space-y-0.5">
            <div className="flex sm:justify-end items-start gap-3">
              <div>
                <p className="font-display text-sm font-semibold text-[#0A1530]">
                  {doc.issuerName}
                </p>
                {doc.registrationNumber && (
                  <p className="font-mono-code text-[10px] text-[#1F55D6] font-medium">
                    {lang === 'ja' ? '登録番号: ' : 'Reg No.: '}
                    {doc.registrationNumber}
                  </p>
                )}
              </div>
              {/* Crisp Geometric Corporate Seal Emblem */}
              <div
                aria-hidden="true"
                className="w-11 h-11 shrink-0 rounded border-[1.5px] border-rose-600/80 text-rose-700/85 flex flex-col items-center justify-center font-mono-code text-[8px] font-bold leading-[1.1] tracking-wider select-none"
              >
                <span>MIRAI</span>
                <span>LAB</span>
                <span>之印</span>
              </div>
            </div>
            <p className="pt-1">{doc.issuerAddress}</p>
            <p className="font-mono-code text-[10px]">
              TEL: {doc.issuerPhone} · {doc.issuerEmail}
            </p>
          </div>
        </div>

        {/* Grand Total Hero Strip */}
        <div
          className={`rounded-xl px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            isDawn
              ? 'bg-[#F3F7FE] border border-[#BFD4F7]'
              : 'bg-[#F8FAFC] border-y-2 border-[#0A1530] rounded-none'
          }`}
        >
          <div>
            <span className="text-xs font-semibold text-[#4C5E7D]">
              {lang === 'ja' ? meta.totalJa : meta.totalEn}
            </span>
            {doc.type === 'receipt' && doc.receiptMemo && (
              <p className="text-[11px] text-[#5B6B86] mt-0.5">{doc.receiptMemo}</p>
            )}
          </div>
          <span className="font-display text-3xl font-bold tracking-tight text-[#0A1530] tabular-nums">
            {formatJpy(totals.grandTotal)}
            {lang === 'ja' && <span className="text-xs font-normal text-[#5B6B86] ml-1">-</span>}
          </span>
        </div>

        {/* Receipt Stamp Box */}
        {doc.type === 'receipt' && (
          <div className="flex flex-wrap items-center justify-between gap-4 text-[11px]">
            <p className="text-[#3B4E6E]">
              {lang === 'ja'
                ? `上記金額を正に領収いたしました。（お支払方法：${doc.paymentMethod}）`
                : `Received with thanks via ${doc.paymentMethod}.`}
            </p>
            <div className="w-28 h-16 border border-dashed border-[#9BB6EC] rounded-md flex items-center justify-center text-center text-[9px] text-[#7A8BA8] px-2">
              {lang === 'ja' ? '電子発行につき収入印紙不要' : 'Electronic Receipt\nNo Stamp Required'}
            </div>
          </div>
        )}

        {/* Line Items Table */}
        <table className="w-full border-collapse text-[11.5px]">
          <thead>
            <tr className="bg-[#0A1530] text-white text-left text-[10px] uppercase tracking-wider">
              <th className="px-3.5 py-2.5">{lang === 'ja' ? '摘要・品目' : 'Description'}</th>
              <th className="px-3 py-2.5 text-right w-16">{lang === 'ja' ? '数量' : 'Qty'}</th>
              <th className="px-3 py-2.5 text-right w-28">{lang === 'ja' ? '単価' : 'Unit Price'}</th>
              <th className="px-3 py-2.5 text-right w-16">{lang === 'ja' ? '税率' : 'Tax'}</th>
              <th className="px-3.5 py-2.5 text-right w-28">{lang === 'ja' ? '金額' : 'Amount'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3ECFA] border-b border-[#0A1530]">
            {doc.items.map((item, idx) => (
              <tr key={idx} className={idx % 2 === 1 ? 'bg-[#FAFBFD]' : ''}>
                <td className="px-3.5 py-2.5 text-[#0A1530]">
                  {item.description}
                  {item.taxRate === 8 && (
                    <span className="ml-1 text-[10px] text-[#1F55D6]">※</span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-right font-mono-code tabular-nums">
                  {item.quantity}
                </td>
                <td className="px-3 py-2.5 text-right font-mono-code tabular-nums">
                  {formatJpy(item.unitPrice)}
                </td>
                <td className="px-3 py-2.5 text-right font-mono-code tabular-nums text-[#5B6B86]">
                  {item.taxRate}%
                </td>
                <td className="px-3.5 py-2.5 text-right font-mono-code font-medium tabular-nums">
                  {formatJpy(item.quantity * item.unitPrice)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Tax Bucket Breakdown + Totals Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
          <div className="sm:col-span-6 space-y-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5B6B86]">
              {lang === 'ja' ? '税率別内訳（インボイス記載要件）' : 'Tax Rate Breakdown'}
            </p>
            <div className="rounded-lg border border-[#DCE6F7] divide-y divide-[#EAF1FC] text-[11px]">
              {totals.buckets.map((b) => (
                <div key={b.rate} className="px-3 py-1.5 flex items-center justify-between font-mono-code tabular-nums">
                  <span className="text-[#4C5E7D]">
                    {b.rate}%{b.rate === 8 ? ' (軽減※)' : ''} {lang === 'ja' ? '対象' : 'base'}:{' '}
                    {formatJpy(b.taxableAmount)}
                  </span>
                  <span className="font-semibold text-[#0A1530]">
                    {lang === 'ja' ? '税' : 'Tax'} {formatJpy(b.taxAmount)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="sm:col-span-6 space-y-1.5 text-xs">
            <div className="flex justify-between py-1 border-b border-[#E5EEFB]">
              <span className="text-[#5B6B86]">{lang === 'ja' ? '小計（税抜）' : 'Subtotal'}</span>
              <span className="font-mono-code font-medium tabular-nums">
                {formatJpy(totals.subtotal)}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#E5EEFB]">
              <span className="text-[#5B6B86]">{lang === 'ja' ? '消費税合計' : 'Total Tax'}</span>
              <span className="font-mono-code font-medium tabular-nums">
                {formatJpy(totals.taxTotal)}
              </span>
            </div>
            <div className="flex justify-between py-2 text-sm font-bold text-[#0A1530]">
              <span>{lang === 'ja' ? '合計（税込）' : 'Grand Total'}</span>
              <span className="font-mono-code tabular-nums">{formatJpy(totals.grandTotal)}</span>
            </div>
          </div>
        </div>

        {/* Proposal / SOW SLA Grid & Signature Blocks */}
        {(doc.type === 'proposal' || doc.type === 'estimate') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="rounded-lg border border-[#DCE6F7] p-3.5 text-[11px] space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5B6B86]">
                {lang === 'ja' ? 'ご発注承認欄（発注者）' : 'Client Approval'}
              </p>
              <div className="h-9 border-b border-[#C9D8F5]" />
              <p className="text-[10px] text-[#7A8BA8]">
                {lang === 'ja' ? '日付 / ご署名・押印' : 'Date / Authorized Signature'}
              </p>
            </div>
            <div className="rounded-lg border border-[#DCE6F7] bg-[#F8FAFE] p-3.5 text-[11px] space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1F55D6]">
                {lang === 'ja' ? '進行・SLAコミットメント' : 'Delivery & SLA'}
              </p>
              <p className="text-[#334666]">
                {lang === 'ja'
                  ? '・平日 9:00–21:00 JST 一次回答（原則4時間以内）\n・ステージング事前検証＆無停止ロールアウト標準対応\n・成果物著作権は検収完了後に貴社へ帰属'
                  : '• Mon–Fri 9:00–21:00 JST direct engineer reply (< 4h)\n• Staging verification & zero-downtime rollout standard\n• Full IP assignment upon acceptance'}
              </p>
            </div>
          </div>
        )}

        {/* Bank Transfer & Notes */}
        <footer className="rounded-xl bg-[#F8FAFE] border border-[#DCE6F7] p-4 space-y-2 text-[11px]">
          {(doc.type === 'invoice' || doc.type === 'estimate') && doc.bankInfo && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5B6B86]">
                {lang === 'ja' ? 'お振込先' : 'Bank Transfer Details'}
              </p>
              <p className="font-medium text-[#0A1530] mt-0.5">{doc.bankInfo}</p>
            </div>
          )}
          {doc.notes && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5B6B86]">
                {lang === 'ja' ? '備考' : 'Notes'}
              </p>
              <p className="text-[#3B4E6E] mt-0.5 whitespace-pre-line">{doc.notes}</p>
            </div>
          )}
        </footer>
      </div>
    </article>
  );
}
