import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSearchIndex, filterSearchItems } from './search';

test('search index covers pages, services, work, and blog in both languages', () => {
  const jaIndex = buildSearchIndex('ja');
  const enIndex = buildSearchIndex('en');
  assert.ok(jaIndex.length >= 15);
  assert.ok(enIndex.length >= 15);

  const secResults = filterSearchItems(enIndex, 'Security');
  assert.ok(secResults.some((item) => item.href === '/services/security'));

  const jpResults = filterSearchItems(jaIndex, 'PHP');
  assert.ok(jpResults.length >= 1);
});
