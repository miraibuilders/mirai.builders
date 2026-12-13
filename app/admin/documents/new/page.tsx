'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus, Printer, Trash2 } from 'lucide-react';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import {
  Banner,
  Button,
  ButtonLink,
  FormField,
  Input,
  Select,
  Textarea,
  PageHeader,
} from '@/components/admin/ui';
import { PdfDocumentSheet } from '@/components/admin/PdfDocumentSheet';
import { INITIAL_ISSUER } from '@/lib/admin/seed';
import { calculateDocumentTotals, formatJpy } from '@/lib/admin/math';
import type {
  CompanyDocument,
  DocumentLineItem,
  DocumentType,
  TemplateVariant,
} from '@/lib/admin/types';

const PREFIX: Record<DocumentType, string> = {
  invoice: 'INV',
  estimate: 'EST',
  receipt: 'RCP',
  proposal: 'PRP',
  delivery_slip: 'DLV',
  health_check: 'HCR',
};

function NewDocumentContent() {
  const searchParams = useSearchParams();
  const initType = (searchParams.get('type') as DocumentType | null) ?? 'invoice';
  const initLeadId = searchParams.get('leadId') ?? '';

  const { state, createDocument } = useAdminStore();
  const linkedLead = state.leads.find((l) => l.id === initLeadId);

  const [type, setType] = useState<DocumentType>(initType);
  const [leadId, setLeadId] = useState(initLeadId);
  const [templateVariant, setTemplateVariant] = useState<TemplateVariant>('modern_dawn');
  const [docLocale, setDocLocale] = useState<'ja' | 'en'>('ja');
  const [partnerName, setPartnerName] = useState(linkedLead?.company ?? '株式会社青葉精機製作所');
  const [partnerAddress, setPartnerAddress] = useState('東京都渋谷区道玄坂1-12-1');
  const [partnerContact, setPartnerContact] = useState(
    linkedLead?.contactName ? `${linkedLead.contactName} 様` : 'ご担当者様'
  );
  const [subject, setSubject] = useState(
    initType === 'health_check'
      ? '無料Webサイト診断レポート'
      : 'システム刷新・セキュリティ強化支援'
  );
  const [issueDate, setIssueDate] = useState('2026-12-11');
  const [dueDate, setDueDate] = useState('2027-01-10');
  const [transactionDate, setTransactionDate] = useState('2026-12-11');
  const [invoiceNumber, setInvoiceNumber] = useState(
    () => `${PREFIX[initType]}-2026-${String(state.documents.length + 143).padStart(3, '0')}`
  );
  const [issuerName, setIssuerName] = useState(INITIAL_ISSUER.issuerName);
  const [registrationNumber, setRegistrationNumber] = useState(INITIAL_ISSUER.registrationNumber);
  const [receiptMemo, setReceiptMemo] = useState('但し、システム開発・保守費用として');
  const [paymentMethod, setPaymentMethod] = useState('銀行振込');
  const [notes, setNotes] = useState(
    'インボイス制度（適格請求書等保存方式）対応。お振込手数料は貴社にてご負担をお願いいたします。'
  );
  const [items, setItems] = useState<DocumentLineItem[]>([
    { description: '要件整理・アーキテクチャ設計', quantity: 1, unitPrice: 300000, taxRate: 10 },
    { description: 'フロントエンド実装・セキュリティ改修', quantity: 1, unitPrice: 550000, taxRate: 10 },
  ]);

  // Health Check specific quick editors
  const [targetUrl, setTargetUrl] = useState(linkedLead?.websiteUrl || 'https://example.co.jp');
  const [overallScore, setOverallScore] = useState(74);
  const [overallGrade, setOverallGrade] = useState<'A' | 'B' | 'C' | 'D'>('B');

  const [createdDoc, setCreatedDoc] = useState<CompanyDocument | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const previewDoc: CompanyDocument = useMemo(
    () => ({
      id: 'preview',
      type,
      leadId: leadId || null,
      templateVariant,
      partnerName: partnerName || 'Recipient Name',
      partnerAddress,
      partnerContact,
      subject,
      issueDate,
      dueDate,
      transactionDate,
      invoiceNumber,
      issuerName,
      issuerAddress: INITIAL_ISSUER.issuerAddress,
      issuerEmail: INITIAL_ISSUER.issuerEmail,
      issuerPhone: INITIAL_ISSUER.issuerPhone,
      registrationNumber,
      bankInfo: INITIAL_ISSUER.bankInfo,
      paymentMethod,
      receiptMemo,
      notes,
      status: 'draft',
      locale: docLocale,
      items,
      healthCheck:
        type === 'health_check'
          ? {
              targetUrl,
              scannedAt: `${issueDate} 10:00 JST`,
              overallGrade,
              overallScore,
              executiveSummary:
                'Passive assessment completed across TLS transport, HTTP security headers, public CMS exposure, mobile speed, and structured SEO data.',
              executiveSummaryJa:
                'SSL/TLS暗号化・HTTPセキュリティヘッダー・CMS公開範囲・モバイル表示速度・構造化データの5領域について非侵入型点検を実施しました。',
              categoryScores: [
                { label: 'TLS & Transport', labelJa: 'SSL/TLS・暗号化', score: 94 },
                { label: 'Security Headers', labelJa: 'セキュリティヘッダー', score: Math.max(30, overallScore - 20) },
                { label: 'CMS & Exposure', labelJa: 'CMS・公開範囲', score: overallScore },
                { label: 'Mobile Speed', labelJa: 'モバイル表示速度', score: Math.max(35, overallScore - 6) },
                { label: 'SEO & Structure', labelJa: '構造化データ・SEO', score: 86 },
              ],
              findings: [
                {
                  category: 'Security',
                  item: 'HSTS / Content-Security-Policy edge headers missing',
                  status: 'warning',
                  detail: 'Adding baseline browser security headers strengthens protection against script injection.',
                  recommendation: 'Configure headers safely at the reverse proxy or CDN layer.',
                },
                {
                  category: 'Performance',
                  item: 'Image optimization opportunity on above-the-fold hero',
                  status: 'warning',
                  detail: 'Modern WebP/AVIF formats reduce mobile first-paint wait times significantly.',
                  recommendation: 'Convert primary imagery and declare explicit width/height dimensions.',
                },
                {
                  category: 'Transport',
                  item: 'Valid TLS certificate chain detected',
                  status: 'pass',
                  detail: 'HTTPS redirection and certificate trust chain are healthy.',
                  recommendation: 'Keep automated renewal monitoring enabled.',
                },
              ],
              roadmap: [
                { phase: 'Week 1 · Harden', action: 'Enable HSTS, CSP report-only, and lock admin paths.', effort: '1–2 days' },
                { phase: 'Week 2 · Speed', action: 'Compress media payloads and trim render-blocking scripts.', effort: '2 days' },
                { phase: 'Week 3 · Verify', action: 'Re-scan and deliver final runbook to your team.', effort: '1 day' },
              ],
            }
          : undefined,
    }),
    [
      type,
      leadId,
      templateVariant,
      partnerName,
      partnerAddress,
      partnerContact,
      subject,
      issueDate,
      dueDate,
      transactionDate,
      invoiceNumber,
      issuerName,
      registrationNumber,
      paymentMethod,
      receiptMemo,
      notes,
      docLocale,
      items,
      targetUrl,
      overallGrade,
      overallScore,
    ]
  );

  const totals = useMemo(() => calculateDocumentTotals(items), [items]);

  const handleTypeChange = (nextType: DocumentType) => {
    setType(nextType);
    setInvoiceNumber((prev) => prev.replace(/^[A-Z]{3}-/, `${PREFIX[nextType]}-`));
  };

  const handleLeadChange = (nextLeadId: string) => {
    setLeadId(nextLeadId);
    const found = state.leads.find((l) => l.id === nextLeadId);
    if (found) {
      setPartnerName(found.company);
      if (found.contactName) setPartnerContact(`${found.contactName} 様`);
      if (found.websiteUrl) setTargetUrl(found.websiteUrl);
    }
  };

  const updateLine = (idx: number, patch: Partial<DocumentLineItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!partnerName.trim()) {
      setErrorMsg('[PARTNER_REQUIRED] Recipient name is required.');
      return;
    }
    if (type !== 'health_check' && items.length === 0) {
      setErrorMsg('[ITEMS_REQUIRED] Add at least one line item.');
      return;
    }
    const { id: _unused, ...payload } = previewDoc;
    void _unused;
    const saved = createDocument(payload);
    setCreatedDoc(saved);
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          title="New document"
          description="Compose a print-ready A4 PDF with live subtotal/tax preview."
          actions={
            <>
              <ButtonLink href="/documents" variant="secondary">
                Back to documents
              </ButtonLink>
              <Button variant="primary" onClick={() => window.print()}>
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print / Save as PDF</span>
              </Button>
            </>
          }
        />
      </div>

      {createdDoc && (
        <div className="no-print document-status success" role="status">
          <Banner tone="success" title="Document created">
            Saved <strong>{createdDoc.invoiceNumber}</strong> to your workspace.{' '}
            <button
              type="button"
              onClick={() => window.print()}
              className="underline font-semibold ml-1 cursor-pointer"
            >
              Download PDF
            </button>
          </Banner>
        </div>
      )}

      {errorMsg && (
        <div className="no-print document-status error" role="alert">
          <Banner tone="danger" title="Document not created">
            {errorMsg}
          </Banner>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Form Editor Column */}
        <form onSubmit={handleSubmit} className="no-print xl:col-span-5 space-y-5">
          {/* Setup */}
          <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-3.5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#5B6B86]">
              Document setup
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label="Type" htmlFor="doc-type" required>
                <Select
                  id="doc-type"
                  name="type"
                  value={type}
                  onChange={(e) => handleTypeChange(e.target.value as DocumentType)}
                >
                  <option value="invoice">invoice (適格請求書)</option>
                  <option value="estimate">estimate (御見積書)</option>
                  <option value="receipt">receipt (領収書)</option>
                  <option value="health_check">health_check (無料診断レポート)</option>
                  <option value="proposal">proposal (ご提案書 / SOW)</option>
                  <option value="delivery_slip">delivery_slip (納品書)</option>
                </Select>
              </FormField>

              <FormField label="Template variant" htmlFor="doc-variant">
                <Select
                  id="doc-variant"
                  name="templateVariant"
                  value={templateVariant}
                  onChange={(e) => setTemplateVariant(e.target.value as TemplateVariant)}
                >
                  <option value="modern_dawn">modern_dawn</option>
                  <option value="classic_jp">classic_jp</option>
                  <option value="minimal_en">minimal_en</option>
                </Select>
              </FormField>

              <FormField label="Link to CRM lead" htmlFor="doc-lead" optional>
                <Select
                  id="doc-lead"
                  name="leadId"
                  value={leadId}
                  onChange={(e) => handleLeadChange(e.target.value)}
                >
                  <option value="">None</option>
                  {state.leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.company}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Output language" htmlFor="doc-locale">
                <Select
                  id="doc-locale"
                  value={docLocale}
                  onChange={(e) => setDocLocale(e.target.value as 'ja' | 'en')}
                >
                  <option value="ja">日本語 (JA)</option>
                  <option value="en">English (EN)</option>
                </Select>
              </FormField>
            </div>
          </section>

          {/* Recipient & Dates */}
          <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-3.5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#5B6B86]">
              Recipient &amp; dates
            </h2>
            <FormField label="Recipient / Company" htmlFor="doc-partner" required>
              <Input
                id="doc-partner"
                name="partnerName"
                required
                maxLength={120}
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
              />
            </FormField>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label="Contact" htmlFor="doc-contact" optional>
                <Input
                  id="doc-contact"
                  value={partnerContact}
                  onChange={(e) => setPartnerContact(e.target.value)}
                />
              </FormField>
              <FormField label="Document number" htmlFor="doc-num" required>
                <Input
                  id="doc-num"
                  name="invoiceNumber"
                  required
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                />
              </FormField>
            </div>
            <FormField label="Address" htmlFor="doc-addr" optional>
              <Input
                id="doc-addr"
                value={partnerAddress}
                onChange={(e) => setPartnerAddress(e.target.value)}
              />
            </FormField>
            <FormField label="Subject" htmlFor="doc-subject">
              <Input
                id="doc-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </FormField>
            <div className="grid grid-cols-3 gap-2.5">
              <FormField label="Issue date" htmlFor="doc-issue" required>
                <Input
                  id="doc-issue"
                  name="issueDate"
                  type="date"
                  required
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                />
              </FormField>
              <FormField label="Due / Valid" htmlFor="doc-due">
                <Input
                  id="doc-due"
                  name="dueDate"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </FormField>
              <FormField label="Txn date" htmlFor="doc-txn">
                <Input
                  id="doc-txn"
                  name="transactionDate"
                  type="date"
                  value={transactionDate}
                  onChange={(e) => setTransactionDate(e.target.value)}
                />
              </FormField>
            </div>
          </section>

          {/* Issuer Details */}
          <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#5B6B86]">
              Issuer details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label="Issuer name" htmlFor="doc-issuer">
                <Input
                  id="doc-issuer"
                  name="issuerName"
                  value={issuerName}
                  onChange={(e) => setIssuerName(e.target.value)}
                />
              </FormField>
              <FormField label="Registration number" htmlFor="doc-reg">
                <Input
                  id="doc-reg"
                  name="registrationNumber"
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                />
              </FormField>
            </div>
            {type === 'receipt' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField label="Receipt memo (但し書き)" htmlFor="doc-memo">
                  <Input
                    id="doc-memo"
                    value={receiptMemo}
                    onChange={(e) => setReceiptMemo(e.target.value)}
                  />
                </FormField>
                <FormField label="Payment method" htmlFor="doc-method">
                  <Input
                    id="doc-method"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  />
                </FormField>
              </div>
            )}
          </section>

          {/* Health Check Inputs OR Line Items */}
          {type === 'health_check' ? (
            <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#5B6B86]">
                Health check snapshot
              </h2>
              <FormField label="Target URL" htmlFor="hc-url">
                <Input
                  id="hc-url"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                />
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Overall grade" htmlFor="hc-grade">
                  <Select
                    id="hc-grade"
                    value={overallGrade}
                    onChange={(e) => setOverallGrade(e.target.value as 'A' | 'B' | 'C' | 'D')}
                  >
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                  </Select>
                </FormField>
                <FormField label="Score (0–100)" htmlFor="hc-score">
                  <Input
                    id="hc-score"
                    type="number"
                    min={0}
                    max={100}
                    value={overallScore}
                    onChange={(e) => setOverallScore(Math.max(0, Math.min(100, Number(e.target.value))))}
                  />
                </FormField>
              </div>
            </section>
          ) : (
            <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#5B6B86]">
                  Line items
                </h2>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setItems((prev) => [
                      ...prev,
                      { description: '', quantity: 1, unitPrice: 100000, taxRate: 10 },
                    ])
                  }
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add line</span>
                </Button>
              </div>

              <div className="space-y-2.5">
                {items.map((item, idx) => {
                  const n = idx + 1;
                  return (
                    <div
                      key={idx}
                      className="rounded-xl border border-[#E3ECFA] bg-[#F8FAFE] p-3 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <Input
                          name="item_description[]"
                          aria-label={`Line ${n} description`}
                          placeholder="Item description"
                          value={item.description}
                          onChange={(e) => updateLine(idx, { description: e.target.value })}
                        />
                        <button
                          type="button"
                          aria-label={`Remove line ${n}`}
                          onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-2 rounded-lg text-[#7A8BA8] hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <Input
                          name="item_quantity[]"
                          type="number"
                          min={0}
                          aria-label={`Line ${n} quantity`}
                          value={item.quantity}
                          onChange={(e) => updateLine(idx, { quantity: Number(e.target.value) })}
                        />
                        <Input
                          name="item_unit_price[]"
                          type="number"
                          min={0}
                          aria-label={`Line ${n} unit price`}
                          value={item.unitPrice}
                          onChange={(e) => updateLine(idx, { unitPrice: Number(e.target.value) })}
                        />
                        <Select
                          name="item_tax_rate[]"
                          aria-label={`Line ${n} tax rate`}
                          value={item.taxRate}
                          onChange={(e) =>
                            updateLine(idx, { taxRate: Number(e.target.value) as 10 | 8 | 0 })
                          }
                        >
                          <option value={10}>10%</option>
                          <option value={8}>8% (軽減)</option>
                          <option value={0}>0%</option>
                        </Select>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-[#E3ECFA] flex items-center justify-between text-xs">
                <span className="text-[#5B6B86]">
                  Subtotal {formatJpy(totals.subtotal)} + Tax {formatJpy(totals.taxTotal)}
                </span>
                <span className="font-mono-code text-sm font-bold text-[#0A1530]">
                  {formatJpy(totals.grandTotal)}
                </span>
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5">
            <FormField label="Notes / Disclaimer" htmlFor="doc-notes">
              <Textarea
                id="doc-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </FormField>
          </section>

          <Button type="submit" variant="primary" className="w-full h-10">
            Create document
          </Button>
        </form>

        {/* Live Synchronized A4 Preview */}
        <div className="xl:col-span-7 xl:sticky xl:top-20">
          <div className="no-print flex items-center justify-between mb-2.5 text-xs text-[#5B6B86]">
            <span className="font-semibold text-[#0A1530]">Live A4 Preview</span>
            <span>Exact print output</span>
          </div>
          <PdfDocumentSheet doc={previewDoc} />
        </div>
      </div>
    </div>
  );
}

export default function NewDocumentPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#5B6B86]">Loading builder...</div>}>
      <NewDocumentContent />
    </Suspense>
  );
}
