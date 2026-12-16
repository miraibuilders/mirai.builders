import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCountryReadiness,
  isPersonalNameLikeLocalPart,
  lintCampaignTemplate,
  previewScoringImpact,
  renderEmailTemplate,
  rescoreProspect,
  validateScoringConfig,
} from './scoring';
import { createInitialLeadBotState } from './seed';
import type {
  CountryCode,
  Prospect,
  ProspectTier,
  ScoreRuleHit,
  ScoringConfig,
} from './types';

function ruleHit(
  id: string,
  ruleKey: string,
  dimension: ScoreRuleHit['dimension'],
  points: number
): ScoreRuleHit {
  return {
    id,
    ruleKey,
    dimension,
    label: { ja: ruleKey, en: ruleKey },
    points,
    decayClass: 'fresh',
    decayMultiplier: 1,
    observedAt: '2026-12-16T00:00:00.000Z',
  };
}

function makeProspect(overrides: Partial<Prospect> = {}): Prospect {
  return {
    id: 'test-prospect',
    country: 'JP',
    businessName: 'Example Co.',
    corporateNumber: '',
    domain: 'example.com',
    websiteUrl: 'https://example.com',
    segment: 'manufacturing',
    region: 'Tokyo',
    status: 'confirmed',
    lane: 'normal',
    tier: 'B',
    provisional: false,
    score: 70,
    sortKey: 70,
    confidence: 0.9,
    websiteStatus: 'verified',
    sourceName: 'test-fixture',
    discoveredAt: '2026-12-16T00:00:00.000Z',
    observationSentence: {
      ja: '公開サイトでHTTPS未設定を確認しました。',
      en: 'We observed HTTPS is not enforced.',
    },
    lockedFields: [],
    dncState: 'clear',
    dimensions: { fit: 30, signal: 25, reachability: 15, timing: 0 },
    ruleHits: [],
    unknowns: [],
    evidences: [],
    provenance: [],
    websiteFindings: [],
    contacts: [],
    timeline: [],
    enrolledCampaignIds: [],
    ...overrides,
  };
}

function configFor(country: CountryCode): ScoringConfig {
  const config = createInitialLeadBotState().scoringConfigs.find((c) => c.country === country);
  if (!config) throw new Error(`missing ${country} scoring config`);
  return config;
}

function withFullRules(config: ScoringConfig): ScoringConfig {
  return {
    ...config,
    active: true,
    rules: [
      { ruleKey: 'fit_rule', dimension: 'fit', label: { ja: 'fit', en: 'fit' }, points: 35, enabled: true },
      { ruleKey: 'signal_rule', dimension: 'signal', label: { ja: 'signal', en: 'signal' }, points: 30, enabled: true },
      { ruleKey: 'reach_rule', dimension: 'reachability', label: { ja: 'reach', en: 'reach' }, points: 20, enabled: true },
      { ruleKey: 'timing_rule', dimension: 'timing', label: { ja: 'timing', en: 'timing' }, points: 15, enabled: true },
    ],
  };
}

function fullRuleHits(): ScoreRuleHit[] {
  return [
    ruleHit('rule-fit', 'fit_rule', 'fit', 35),
    ruleHit('rule-signal', 'signal_rule', 'signal', 30),
    ruleHit('rule-reach', 'reach_rule', 'reachability', 20),
    ruleHit('rule-timing', 'timing_rule', 'timing', 15),
  ];
}

function matrixTotal(matrix: Record<ProspectTier, Record<ProspectTier, number>>): number {
  return Object.values(matrix).reduce(
    (sum, row) => sum + Object.values(row).reduce((a, b) => a + b, 0),
    0
  );
}

test('validateScoringConfig requires caps=100 and strictly descending thresholds', () => {
  const baseCfg = configFor('JP');
  assert.equal(validateScoringConfig(baseCfg).length, 0);

  const badCaps = {
    ...baseCfg,
    dimensionCaps: { ...baseCfg.dimensionCaps, fit: 50 },
  };
  assert.ok(validateScoringConfig(badCaps).some((e) => e.field === 'dimensionCaps'));

  const badThresholds = {
    ...baseCfg,
    tierThresholds: { A: 75, B: 80, C: 50, D: 30 },
  };
  assert.ok(validateScoringConfig(badThresholds).some((e) => e.field === 'tierThresholds'));
});

test('rescoreProspect marks A? provisional when website unverified or confidence low', () => {
  const jpCfg = withFullRules(configFor('JP'));
  const provisionalProspect = makeProspect({
    confidence: 0.6,
    websiteStatus: 'unverified',
    dncState: 'clear',
    ruleHits: fullRuleHits(),
  });
  const rescored = rescoreProspect(provisionalProspect, jpCfg);
  assert.equal(rescored.tier, 'A');
  assert.equal(rescored.provisional, true);

  const verifiedCopy = {
    ...provisionalProspect,
    websiteStatus: 'verified' as const,
    confidence: 0.92,
  };
  const verifiedResult = rescoreProspect(verifiedCopy, jpCfg);
  assert.equal(verifiedResult.provisional, false);
});

test('previewScoringImpact computes tier transition matrix and top movers', () => {
  const jpCfg = withFullRules(configFor('JP'));
  const prospects: Prospect[] = [
    makeProspect({
      id: 'p1',
      businessName: 'A',
      tier: 'A',
      score: 90,
      sortKey: 90,
      ruleHits: fullRuleHits(),
    }),
    makeProspect({
      id: 'p2',
      businessName: 'B',
      tier: 'B',
      score: 72,
      sortKey: 72,
      ruleHits: fullRuleHits(),
    }),
  ];
  const stricter: ScoringConfig = {
    ...jpCfg,
    version: 2,
    tierThresholds: { A: 95, B: 80, C: 65, D: 45 },
  };
  const impact = previewScoringImpact(prospects, stricter);
  assert.ok(impact.topMovers.length > 0);
  assert.equal(matrixTotal(impact.matrix), prospects.length);
});

test('isPersonalNameLikeLocalPart accepts role addresses and rejects personal names', () => {
  assert.equal(isPersonalNameLikeLocalPart('info@example.co.jp'), false);
  assert.equal(isPersonalNameLikeLocalPart('security@example.co.jp'), false);
  assert.equal(isPersonalNameLikeLocalPart('taro.yamada@example.co.jp'), true);
  assert.equal(isPersonalNameLikeLocalPart('tanaka@example.co.jp'), true);
});

test('renderEmailTemplate interpolates tokens and lints missing optout_url', () => {
  const prospect = makeProspect();
  const sender = createInitialLeadBotState().countrySettings.JP.senderIdentity;

  const bad = lintCampaignTemplate('Subject', 'Hello {{business.name}}');
  assert.equal(bad.ok, false);

  const goodTpl =
    'Hello {{contact.salutation}} — {{observation.sentence}} ({{optout_url}}) / {{sender.address}}';
  assert.equal(lintCampaignTemplate('Quick check', goodTpl).ok, true);

  const rendered = renderEmailTemplate(
    goodTpl,
    prospect,
    sender,
    'en',
    'https://mirailab.jp/u/tok-1'
  );
  assert.ok(rendered.includes('https://mirailab.jp/u/tok-1'));
  assert.ok(!rendered.includes('{{'));
});

test('computeCountryReadiness reflects DE email blocked until legal review', () => {
  const seed = createInitialLeadBotState();
  const deChecklist = computeCountryReadiness(
    seed.countrySettings.DE,
    seed.sources,
    seed.scoringConfigs,
    seed.killSwitchActive
  );
  const legal = deChecklist.find((item) => item.key === 'legal');
  assert.equal(legal?.passed, false);
});
