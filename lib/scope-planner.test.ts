import test from 'node:test';
import assert from 'node:assert/strict';
import { buildScopePlan } from './scope-planner.ts';

test('buildScopePlan always yields 4 ordered stages and matching contact query string', () => {
  const plan = buildScopePlan({
    discipline: 'security',
    state: 'legacy',
    pace: 'focused',
  });
  assert.equal(plan.stages.length, 4);
  assert.deepEqual(
    plan.stages.map((s) => s.index),
    ['01', '02', '03', '04']
  );
  assert.equal(plan.contactHref, '/contact?topic=security&state=legacy');
  const sumShare = plan.stages.reduce((acc, s) => acc + s.sharePercent, 0);
  assert.ok(sumShare >= 96 && sumShare <= 104, `Expected sum near 100, got ${sumShare}`);
});

test('legacy engineering takes longer than focused CMS security', () => {
  const legacyEng = buildScopePlan({
    discipline: 'engineering',
    state: 'legacy',
    pace: 'standard',
  });
  const cmsSec = buildScopePlan({
    discipline: 'security',
    state: 'cms',
    pace: 'focused',
  });
  const engWeeks = Number.parseInt(legacyEng.totalWeeksLabel.en, 10);
  const secWeeks = Number.parseInt(cmsSec.totalWeeksLabel.en, 10);
  assert.ok(engWeeks > secWeeks, `Expected ${engWeeks} > ${secWeeks}`);
});
