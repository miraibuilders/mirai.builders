import test from 'node:test';
import assert from 'node:assert/strict';
import { computeScore, DEFAULT_ENGINE_CONFIG } from './engine';

function facts(overrides: Record<string, unknown> = {}) {
  return {
    websiteStatus: 'has_site',
    hasSecurityHeaderGap: true,
    legacyCms: true,
    hasRoleInbox: true,
    recentRegistryUpdate: true,
    segment: 'manufacturing',
    region: 'Tokyo (関東)',
    employeeCount: 120,
    dnc: 'clear' as const,
    lane: 'normal' as const,
    confidence: 0.9,
    lastSeenDaysAgo: 1,
    ...overrides,
  } as any;
}

test('all rules hit produces a tier A score within caps', () => {
  const result = computeScore(facts(), DEFAULT_ENGINE_CONFIG);
  assert.equal(result.total, 95);
  assert.equal(result.tier, 'A');
  assert.equal(result.provisional, false);
});

test('dnc suppression forces tier X', () => {
  const result = computeScore(facts({ dnc: 'suppressed' }), DEFAULT_ENGINE_CONFIG);
  assert.equal(result.tier, 'X');
});

test('stale freshness decays timing and lowers score', () => {
  const fresh = computeScore(facts(), DEFAULT_ENGINE_CONFIG);
  const stale = computeScore(facts({ lastSeenDaysAgo: 120 }), DEFAULT_ENGINE_CONFIG);
  assert.ok(stale.total < fresh.total, 'stale score should be lower');
  assert.equal(stale.tier, 'C');
});

test('verify lane adds queue boost to sortKey', () => {
  const normal = computeScore(facts({ lane: 'normal' }), DEFAULT_ENGINE_CONFIG);
  const verify = computeScore(facts({ lane: 'verify' }), DEFAULT_ENGINE_CONFIG);
  assert.equal(verify.sortKey - normal.sortKey, DEFAULT_ENGINE_CONFIG.queueVerifyBoost);
});

test('low confidence marks tier A provisional', () => {
  const result = computeScore(facts({ confidence: 0.5 }), DEFAULT_ENGINE_CONFIG);
  assert.equal(result.tier, 'A');
  assert.equal(result.provisional, true);
});
