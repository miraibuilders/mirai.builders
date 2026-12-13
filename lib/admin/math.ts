import type { DncKind, DocumentLineItem, LeadTier } from './types';

export interface TaxBucket {
  rate: 10 | 8 | 0;
  taxableAmount: number;
  taxAmount: number;
}

export interface DocumentTotals {
  subtotal: number;
  taxTotal: number;
  grandTotal: number;
  buckets: TaxBucket[];
}

export function calculateDocumentTotals(items: DocumentLineItem[]): DocumentTotals {
  const bucketMap = new Map<10 | 8 | 0, number>([
    [10, 0],
    [8, 0],
    [0, 0],
  ]);

  let subtotal = 0;
  for (const item of items) {
    const qty = Number.isFinite(item.quantity) ? Math.max(0, item.quantity) : 0;
    const price = Number.isFinite(item.unitPrice) ? Math.max(0, item.unitPrice) : 0;
    const lineAmount = Math.round(qty * price);
    subtotal += lineAmount;
    const rate: 10 | 8 | 0 = item.taxRate === 8 || item.taxRate === 0 ? item.taxRate : 10;
    bucketMap.set(rate, (bucketMap.get(rate) ?? 0) + lineAmount);
  }

  const buckets: TaxBucket[] = ([10, 8, 0] as const)
    .map((rate) => {
      const taxableAmount = bucketMap.get(rate) ?? 0;
      const taxAmount = Math.floor((taxableAmount * rate) / 100);
      return { rate, taxableAmount, taxAmount };
    })
    .filter((b) => b.taxableAmount > 0);

  const taxTotal = buckets.reduce((sum, b) => sum + b.taxAmount, 0);
  return {
    subtotal,
    taxTotal,
    grandTotal: subtotal + taxTotal,
    buckets,
  };
}

export function formatJpy(amount: number): string {
  return `¥${Math.round(amount).toLocaleString('ja-JP')}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function computeLeadTier(score: number): LeadTier {
  if (score >= 80) return 'A';
  if (score >= 55) return 'B';
  return 'C';
}

export function isDateOverdue(isoDate: string, todayIso: string): boolean {
  if (!isoDate) return false;
  return isoDate.slice(0, 10) < todayIso.slice(0, 10);
}

export function normalizeDncValue(kind: DncKind, raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  switch (kind) {
    case 'corporate_number':
      return trimmed.replace(/[^0-9]/g, '');
    case 'domain':
      return trimmed
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .split('/')[0]
        .split('?')[0]
        .trim();
    case 'phone':
      return trimmed.replace(/[^\d+]/g, '');
    case 'name_key':
      return trimmed.toLowerCase().replace(/\s+/g, ' ');
  }
}

export function generateSlug(title: string): string {
  const ascii = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return ascii || `post-${Date.now().toString(36)}`;
}
