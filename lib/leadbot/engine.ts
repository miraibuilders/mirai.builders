export type EngineTier = 'A' | 'B' | 'C' | 'D' | 'X';
export type EngineDimension = 'fit' | 'signal' | 'reachability' | 'timing';

export interface EngineRule {
  ruleKey: string;
  dimension: EngineDimension;
  points: number;
  enabled: boolean;
}

export interface EngineConfig {
  dimensionCaps: Record<EngineDimension, number>;
  tierThresholds: { A: number; B: number; C: number; D: number };
  minConfidenceForAB: number;
  freshnessDecayDays: {
    agingStart: number;
    staleStart: number;
    agingMultiplier: number;
    staleMultiplier: number;
  };
  queueVerifyBoost: number;
  rules: EngineRule[];
}

export interface ProspectFacts {
  websiteStatus: string;
  hasSecurityHeaderGap: boolean;
  legacyCms: boolean;
  hasRoleInbox: boolean;
  recentRegistryUpdate: boolean;
  segment?: string | null;
  region?: string | null;
  employeeCount?: number | null;
  dnc: 'clear' | 'suppressed' | 'unsubscribed';
  lane: 'normal' | 'verify';
  confidence: number;
  lastSeenDaysAgo: number;
  customHits?: Record<string, boolean>;
}

export interface ScoreResult {
  total: number;
  tier: EngineTier;
  confidence: number;
  provisional: boolean;
  sortKey: number;
  dimensions: Record<EngineDimension, number>;
  breakdown: {
    dimensions: Record<EngineDimension, number>;
    rules: { ruleKey: string; dimension: EngineDimension; hit: boolean; points: number }[];
    decay: number;
  };
}

export const DEFAULT_ENGINE_CONFIG: EngineConfig = {
  dimensionCaps: { fit: 35, signal: 30, reachability: 20, timing: 15 },
  tierThresholds: { A: 84, B: 68, C: 50, D: 32 },
  minConfidenceForAB: 0.72,
  freshnessDecayDays: {
    agingStart: 30,
    staleStart: 90,
    agingMultiplier: 0.8,
    staleMultiplier: 0.5,
  },
  queueVerifyBoost: 15,
  rules: [
    { ruleKey: 'size_midmarket_fit', dimension: 'fit', points: 30, enabled: true },
    { ruleKey: 'missing_security_headers', dimension: 'signal', points: 25, enabled: true },
    { ruleKey: 'legacy_cms_footprint', dimension: 'signal', points: 18, enabled: true },
    { ruleKey: 'published_role_inbox', dimension: 'reachability', points: 20, enabled: true },
    { ruleKey: 'recent_registry_update', dimension: 'timing', points: 15, enabled: true },
  ],
};

function derivedHits(facts: ProspectFacts): Record<string, boolean> {
  const midmarket =
    facts.employeeCount != null
      ? facts.employeeCount >= 30 && facts.employeeCount <= 250
      : Boolean(facts.segment);

  return {
    size_midmarket_fit: midmarket,
    missing_security_headers: facts.hasSecurityHeaderGap,
    legacy_cms_footprint: facts.legacyCms,
    published_role_inbox: facts.hasRoleInbox,
    recent_registry_update: facts.recentRegistryUpdate,
    ...(facts.customHits || {}),
  };
}

export function computeScore(facts: ProspectFacts, rawConfig?: Partial<EngineConfig> | null): ScoreResult {
  const config: EngineConfig = {
    ...DEFAULT_ENGINE_CONFIG,
    ...(rawConfig || {}),
    dimensionCaps: { ...DEFAULT_ENGINE_CONFIG.dimensionCaps, ...(rawConfig?.dimensionCaps || {}) },
    tierThresholds: { ...DEFAULT_ENGINE_CONFIG.tierThresholds, ...(rawConfig?.tierThresholds || {}) },
    freshnessDecayDays: {
      ...DEFAULT_ENGINE_CONFIG.freshnessDecayDays,
      ...(rawConfig?.freshnessDecayDays || {}),
    },
    rules: rawConfig?.rules && rawConfig.rules.length > 0 ? rawConfig.rules : DEFAULT_ENGINE_CONFIG.rules,
  };

  const decay =
    facts.lastSeenDaysAgo >= config.freshnessDecayDays.staleStart
      ? config.freshnessDecayDays.staleMultiplier
      : facts.lastSeenDaysAgo >= config.freshnessDecayDays.agingStart
        ? config.freshnessDecayDays.agingMultiplier
        : 1;

  const hits = derivedHits(facts);
  const raw: Record<EngineDimension, number> = { fit: 0, signal: 0, reachability: 0, timing: 0 };
  const ruleBreakdown: ScoreResult['breakdown']['rules'] = [];

  for (const rule of config.rules) {
    if (!rule.enabled) continue;
    const hit = Boolean(hits[rule.ruleKey]);
    if (hit) {
      raw[rule.dimension] += Math.round(rule.points * decay);
    }
    ruleBreakdown.push({ ruleKey: rule.ruleKey, dimension: rule.dimension, hit, points: rule.points });
  }

  const dimensions: Record<EngineDimension, number> = {
    fit: Math.min(config.dimensionCaps.fit, Math.max(0, raw.fit)),
    signal: Math.min(config.dimensionCaps.signal, Math.max(0, raw.signal)),
    reachability: Math.min(config.dimensionCaps.reachability, Math.max(0, raw.reachability)),
    timing: Math.min(config.dimensionCaps.timing, Math.max(0, raw.timing)),
  };

  const total = Math.min(
    100,
    Math.max(0, dimensions.fit + dimensions.signal + dimensions.reachability + dimensions.timing)
  );

  let tier: EngineTier = 'X';
  if (facts.dnc === 'clear') {
    if (total >= config.tierThresholds.A) tier = 'A';
    else if (total >= config.tierThresholds.B) tier = 'B';
    else if (total >= config.tierThresholds.C) tier = 'C';
    else if (total >= config.tierThresholds.D) tier = 'D';
    else tier = 'X';
  }

  const lowConfidenceAB =
    (tier === 'A' || tier === 'B') && facts.confidence < config.minConfidenceForAB;
  const unverifiedWebsiteA = tier === 'A' && facts.websiteStatus !== 'has_site';
  const provisional = tier === 'A' ? lowConfidenceAB || unverifiedWebsiteA : lowConfidenceAB;

  const sortKey = total + (facts.lane === 'verify' ? config.queueVerifyBoost : 0);

  return {
    total,
    tier,
    confidence: facts.confidence,
    provisional,
    sortKey,
    dimensions,
    breakdown: { dimensions, rules: ruleBreakdown, decay },
  };
}
