import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveCipherFrame } from './cipher.ts';

test('returns target verbatim when progress >= 1 or input is empty', () => {
  assert.equal(resolveCipherFrame('', 0.3, 'en'), '');
  assert.equal(resolveCipherFrame('what comes next', 1, 'en'), 'what comes next');
  assert.equal(resolveCipherFrame('今のシステムを、未来へ。', 1.2, 'ja'), '今のシステムを、未来へ。');
});

test('preserves length, whitespace, and punctuation while decoding English text', () => {
  const target = "Today's systems, ready.";
  const mid = resolveCipherFrame(target, 0.4, 'en', 2);
  assert.equal(Array.from(mid).length, Array.from(target).length);
  assert.equal(mid[5], "'");
  assert.equal(mid[7], ' ');
  assert.equal(mid[15], ',');
  assert.equal(mid[16], ' ');
  assert.equal(mid[22], '.');
});

test('preserves Japanese punctuation and locks leading characters progressively', () => {
  const target = '今のシステムを、未来へ。';
  const late = resolveCipherFrame(target, 0.8, 'ja', 3);
  const targetChars = Array.from(target);
  const lateChars = Array.from(late);
  assert.equal(lateChars.length, targetChars.length);
  assert.equal(lateChars[7], '、');
  assert.equal(lateChars[11], '。');
  assert.equal(lateChars.slice(0, 5).join(''), targetChars.slice(0, 5).join(''));
});
