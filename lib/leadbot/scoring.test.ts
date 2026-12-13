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

test('validateScoringConfig requires caps=100 and strictly descending thresholds', () => {
  const seed = createInitialLeadBotState();
  const baseCfg = seed.scoringConfigs[0];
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
  const seed = createInitialLeadBotState();
  const jpCfg = seed.scoringConfigs.find((c) => c.country === 'JP')!;
  const provisionalProspect = seed.prospects.find((p) => p.provisional && p.tier === 'A')!;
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
  const seed = createInitialLeadBotState();
  const jpCfg = seed.scoringConfigs.find((c) => c.country === 'JP')!;
  const stricter = {
    ...jpCfg,
    version: 2,
    tierThresholds: { A: 95, B: 80, C: 65, D: 45 },
  };
  const impact = previewScoringImpact(seed.prospects, stricter);
  assert.ok(impact.topMovers.length > 0);
  const totalInMatrix = Object.values(impact.matrix).reduce(
    (sum, row) => sum + Object.values(row).reduce((a, b) => a + b, 0),
    0
  );
  assert.equal(
    totalInMatrix,
    seed.prospects.filter((p) => p.country === 'JP').length
  );
});

test('isPersonalNameLikeLocalPart accepts role addresses and rejects personal names', () => {
  assert.equal(isPersonalNameLikeLocalPart('info@example.co.jp'), false);
  assert.equal(isPersonalNameLikeLocalPart('security@example.co.jp'), false);
  assert.equal(isPersonalNameLikeLocalPart('taro.yamada@example.co.jp'), true);
  assert.equal(isPersonalNameLikeLocalPart('tanaka@example.co.jp'), true);
});

test('renderEmailTemplate interpolates tokens and lints missing optout_url', () => {
  const seed = createInitialLeadBotState();
  const prospect = seed.prospects[0];
  const sender = seed.countrySettings.JP.senderIdentity;

  const bad = lintCampaignTemplate('Subject', 'Hello {{business.name}}');
  assert.equal(bad.ok, false);

  const goodTpl = 'Hello {{contact.salutation}} — {{observation.sentence}} ({{optout_url}}) / {{sender.address}}';
  assert.equal(lintCampaignTemplate('Quick check', goodTpl).ok, true);

  const rendered = renderEmailTemplate(goodTpl, prospect, sender, 'en', 'https://mirailab.jp/u/tok-1');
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
