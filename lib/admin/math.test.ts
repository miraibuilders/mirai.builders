import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDocumentTotals,
  computeLeadTier,
  isDateOverdue,
  normalizeDncValue,
} from './math.ts';

test('calculates Japan Qualified Invoice 10% and 8% tax buckets with floor rounding', () => {
  const res = calculateDocumentTotals([
    { description: 'Development', quantity: 1, unitPrice: 100000, taxRate: 10 },
    { description: 'Reduced rate item', quantity: 2, unitPrice: 1234, taxRate: 8 },
    { description: 'Non-taxable disbursement', quantity: 1, unitPrice: 5000, taxRate: 0 },
  ]);
  assert.equal(res.subtotal, 107468);
  assert.equal(res.buckets.length, 3);
  assert.equal(res.buckets[0].rate, 10);
  assert.equal(res.buckets[0].taxAmount, 10000);
  assert.equal(res.buckets[1].rate, 8);
  assert.equal(res.buckets[1].taxAmount, Math.floor((2468 * 8) / 100));
  assert.equal(res.taxTotal, 10197);
  assert.equal(res.grandTotal, 117665);
});

test('normalizes DNC values across all four identifier kinds', () => {
  assert.equal(normalizeDncValue('corporate_number', '40100-01-998877'), '4010001998877');
  assert.equal(normalizeDncValue('domain', 'HTTPS://www.Example.CO.JP/contact?a=1'), 'example.co.jp');
  assert.equal(normalizeDncValue('phone', '03-5555-0199'), '0355550199');
  assert.equal(normalizeDncValue('name_key', '  Aoba   Seiki  '), 'aoba seiki');
});

test('computes lead tier thresholds and overdue flags cleanly', () => {
  assert.equal(computeLeadTier(85), 'A');
  assert.equal(computeLeadTier(60), 'B');
  assert.equal(computeLeadTier(40), 'C');
  assert.equal(isDateOverdue('2026-12-10', '2026-12-11'), true);
  assert.equal(isDateOverdue('2026-12-11', '2026-12-11'), false);
});
