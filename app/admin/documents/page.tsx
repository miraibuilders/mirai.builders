'use client';

import React, { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Briefcase,
  Eye,
  FileCheck2,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Mail,
  PackageCheck,
  Printer,
  Receipt,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import {
  Badge,
  Button,
  ButtonLink,
  DataTable,
  Modal,
  PageHeader,
  SectionHeader,
  Select,
  type DataTableColumn,
} from '@/components/admin/ui';
import { PdfDocumentSheet } from '@/components/admin/PdfDocumentSheet';
import { calculateDocumentTotals, formatJpy } from '@/lib/admin/math';
import type { CompanyDocument, DocumentType } from '@/lib/admin/types';

const TYPE_INFO: Record<
  DocumentType,
  { label: string; ja: string; tone: 'brand' | 'info' | 'success' | 'warning' | 'neutral' }
> = {
  health_check: { label: 'Health check', ja: '無料診断レポート', tone: 'info' },
  invoice: { label: 'Invoice', ja: '適格請求書', tone: 'brand' },
  estimate: { label: 'Estimate', ja: '御見積書', tone: 'warning' },
  receipt: { label: 'Receipt', ja: '領収書', tone: 'success' },
  proposal: { label: 'Proposal / SOW', ja: 'ご提案書', tone: 'brand' },
  delivery_slip: { label: 'Delivery slip', ja: '納品書', tone: 'neutral' },
};

function TypeIcon({ type }: { type: DocumentType }) {
  const cls = 'w-4 h-4 shrink-0';
  switch (type) {
    case 'health_check':
      return <ShieldAlert className={`${cls} text-[#269AD9]`} aria-hidden="true" />;
    case 'invoice':
      return <FileSpreadsheet className={`${cls} text-[#2A6BFF]`} aria-hidden="true" />;
    case 'estimate':
      return <FileText className={`${cls} text-amber-600`} aria-hidden="true" />;
    case 'receipt':
      return <Receipt className={`${cls} text-emerald-600`} aria-hidden="true" />;
    case 'proposal':
      return <Briefcase className={`${cls} text-indigo-600`} aria-hidden="true" />;
    case 'delivery_slip':
      return <PackageCheck className={`${cls} text-slate-600`} aria-hidden="true" />;
  }
}

function DocumentsContent() {
  const searchParams = useSearchParams();
  const initialType = (searchParams.get('type') as DocumentType | null) ?? 'all';
  const initialPreviewId = searchParams.get('preview');

  const { state, updateDocumentStatus, deleteDocument } = useAdminStore();
  const [typeFilter, setTypeFilter] = useState<DocumentType | 'all'>(initialType);
  const [previewId, setPreviewId] = useState<string | null>(initialPreviewId);
  const [previewLang, setPreviewLang] = useState<'ja' | 'en'>('ja');

  const filtered = useMemo(() => {
    if (typeFilter === 'all') return state.documents;
    return state.documents.filter((d) => d.type === typeFilter);
  }, [state.documents, typeFilter]);

  const activeDoc = useMemo(
    () => state.documents.find((d) => d.id === previewId) ?? null,
    [state.documents, previewId]
  );

  const openDocPreview = (doc: CompanyDocument) => {
    setPreviewLang(doc.locale);
    setPreviewId(doc.id);
  };

  const columns: DataTableColumn<CompanyDocument>[] = useMemo(
    () => [
      {
        key: 'type',
        header: 'Type',
        sortValue: (r) => r.type,
        render: (r) => (
          <div className="flex items-center gap-2.5 whitespace-nowrap">
            <TypeIcon type={r.type} />
            <div>
              <p className="text-xs font-semibold text-[#0A1530]">{TYPE_INFO[r.type].label}</p>
              <p className="text-[10px] font-mono-code text-[#5B6B86]">{r.invoiceNumber}</p>
            </div>
          </div>
        ),
      },
      {
        key: 'partnerName',
        header: 'Recipient',
        sortValue: (r) => r.partnerName,
        render: (r) => (
          <div className="min-w-[180px]">
            <p className="font-semibold text-[#0A1530]">{r.partnerName}</p>
            <p className="text-[11px] text-[#5B6B86] truncate max-w-[260px]">{r.subject}</p>
          </div>
        ),
      },
      {
        key: 'issueDate',
        header: 'Issue date',
        sortValue: (r) => r.issueDate,
        render: (r) => (
          <span className="font-mono-code text-xs text-[#4C5E7D] tabular-nums whitespace-nowrap">
            {r.issueDate}
          </span>
        ),
      },
      {
        key: 'amount',
        header: 'Amount / Grade',
        sortValue: (r) =>
          r.type === 'health_check'
            ? r.healthCheck?.overallScore ?? 0
            : calculateDocumentTotals(r.items).grandTotal,
        render: (r) =>
          r.type === 'health_check' && r.healthCheck ? (
            <Badge tone="brand">
              Grade {r.healthCheck.overallGrade} · {r.healthCheck.overallScore}/100
            </Badge>
          ) : (
            <span className="font-mono-code text-xs font-semibold tabular-nums whitespace-nowrap">
              {formatJpy(calculateDocumentTotals(r.items).grandTotal)}
            </span>
          ),
      },
      {
        key: 'templateVariant',
        header: 'Variant',
        sortValue: (r) => r.templateVariant,
        render: (r) => (
          <div className="flex items-center gap-1.5">
            <Badge tone="neutral">{r.templateVariant}</Badge>
            <Select
              aria-label={`Status for ${r.invoiceNumber}`}
              value={r.status}
              onChange={(e) =>
                updateDocumentStatus(r.id, e.target.value as CompanyDocument['status'])
              }
              className="!h-7 !w-24 !text-[11px] !px-2"
            >
              <option value="draft">draft</option>
              <option value="sent">sent</option>
              <option value="paid">paid</option>
              <option value="approved">approved</option>
            </Select>
          </div>
        ),
      },
      {
        key: 'pdf',
        header: 'PDF',
        render: (r) => (
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <Button size="sm" variant="secondary" onClick={() => openDocPreview(r)}>
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download PDF</span>
            </Button>
            <button
              type="button"
              aria-label={`Delete ${r.invoiceNumber}`}
              onClick={() => deleteDocument(r.id)}
              className="p-1.5 rounded-lg text-[#7A8BA8] hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        ),
      },
    ],
    [deleteDocument, updateDocumentStatus]
  );

  return (
    <div className="space-y-7">
      <PageHeader
        title="Documents"
        description="Generated PDFs, free website health check reports, invoices, receipts, and delivery status."
        actions={
          <>
            <ButtonLink href="/templates" variant="secondary">
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Email templates</span>
            </ButtonLink>
            <ButtonLink href="/documents/new" variant="primary">
              <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New document</span>
            </ButtonLink>
          </>
        }
      />

      {/* Quick-Create PDF Templates Row */}
      <section className="no-print">
        <SectionHeader
          title="Print-ready PDF templates"
          description="Select any document type to create a customized A4 PDF with instant preview."
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {(Object.keys(TYPE_INFO) as DocumentType[]).map((type) => (
            <Link
              key={type}
              href={`/documents/new?type=${type}`}
              className="group rounded-xl border border-[#D4E0F5] bg-white hover:border-[#2A6BFF] p-3.5 flex flex-col justify-between gap-2.5 transition-colors shadow-[0_1px_2px_rgba(10,21,48,0.03)]"
            >
              <TypeIcon type={type} />
              <div>
                <p className="text-xs font-semibold text-[#0A1530] group-hover:text-[#1F55D6]">
                  {TYPE_INFO[type].label}
                </p>
                <p className="text-[11px] text-[#5B6B86]">{TYPE_INFO[type].ja}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Type Filter Pills */}
      <div className="no-print flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setTypeFilter('all')}
          className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            typeFilter === 'all'
              ? 'bg-[#0A1530] text-white'
              : 'bg-white border border-[#D4E0F5] text-[#4C5E7D] hover:text-[#0A1530]'
          }`}
        >
          All ({state.documents.length})
        </button>
        {(Object.keys(TYPE_INFO) as DocumentType[]).map((type) => {
          const count = state.documents.filter((d) => d.type === type).length;
          return (
            <button
              key={type}
              type="button"
              onClick={() => setTypeFilter(type)}
              className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                typeFilter === type
                  ? 'bg-[#2A6BFF] text-white'
                  : 'bg-white border border-[#D4E0F5] text-[#4C5E7D] hover:text-[#0A1530]'
              }`}
            >
              {TYPE_INFO[type].label} ({count})
            </button>
          );
        })}
      </div>

      {/* Documents Table */}
      <div className="no-print">
        <DataTable
          caption="Issued company PDF documents"
          rows={filtered}
          columns={columns}
          tableClassName="document-list"
          searchLabel="Search documents"
          searchPlaceholder="Search recipient, document number, subject..."
          searchMatch={(r, q) =>
            r.partnerName.toLowerCase().includes(q) ||
            r.invoiceNumber.toLowerCase().includes(q) ||
            r.subject.toLowerCase().includes(q) ||
            r.type.toLowerCase().includes(q)
          }
          defaultSortKey="issueDate"
          defaultSortDir="desc"
          emptyTitle="No documents yet"
          emptyDescription="Create an invoice, estimate, receipt, or free health check PDF."
          emptyAction={
            <ButtonLink href="/documents/new" variant="primary">
              <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New document</span>
            </ButtonLink>
          }
        />
      </div>

      {/* Full A4 Print / PDF Preview Modal */}
      <Modal
        open={Boolean(activeDoc)}
        onClose={() => setPreviewId(null)}
        title={activeDoc ? `${activeDoc.invoiceNumber} — ${activeDoc.partnerName}` : ''}
        description={
          activeDoc
            ? `${TYPE_INFO[activeDoc.type].label} · Switch JA/EN or use Print / Save as PDF for crisp A4 export.`
            : ''
        }
        maxWidth="max-w-4xl"
        footer={
          <>
            <div className="mr-auto inline-flex items-center rounded-lg border border-[#C9D8F5] bg-white p-0.5">
              {(['ja', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setPreviewLang(code)}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold uppercase cursor-pointer ${
                    previewLang === code ? 'bg-[#0A1530] text-white' : 'text-[#5B6B86]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
            <Button variant="secondary" onClick={() => setPreviewId(null)}>
              Close
            </Button>
            <Button variant="primary" onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print / Save as PDF</span>
            </Button>
          </>
        }
      >
        {activeDoc && (
          <div className="bg-[#EAF0FA] -m-5 p-4 sm:p-6">
            <PdfDocumentSheet doc={activeDoc} localeOverride={previewLang} />
          </div>
        )}
      </Modal>

      {/* Dedicated Print Root when a document preview is open */}
      {activeDoc && (
        <div className="hidden print:block fixed inset-0 bg-white z-[999]">
          <PdfDocumentSheet doc={activeDoc} localeOverride={previewLang} />
        </div>
      )}
    </div>
  );
}

export default function DocumentsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[#5B6B86]">Loading documents...</div>}>
      <DocumentsContent />
    </Suspense>
  );
}
