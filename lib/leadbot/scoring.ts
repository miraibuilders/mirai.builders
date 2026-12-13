import type {
  Campaign,
  CountrySettingsState,
  LeadBotSource,
  Prospect,
  ProspectTier,
  ScoringConfig,
  SenderIdentity,
} from './types';

export interface ScoringValidationError {
  field: string;
  message: string;
}

export function validateScoringConfig(config: ScoringConfig): ScoringValidationError[] {
  const errors: ScoringValidationError[] = [];
  const capSum =
    config.dimensionCaps.fit +
    config.dimensionCaps.signal +
    config.dimensionCaps.reachability +
    config.dimensionCaps.timing;
  if (capSum !== 100) {
    errors.push({
      field: 'dimensionCaps',
      message: `Dimension caps must sum to 100 (currently ${capSum}).`,
    });
  }
  const { A, B, C, D } = config.tierThresholds;
  if (!(A > B && B > C && C > D && D >= 0 && A <= 100)) {
    errors.push({
      field: 'tierThresholds',
      message: 'Tier thresholds must be strictly descending (A > B > C > D >= 0).',
    });
  }
  if (config.minConfidenceForAB < 0 || config.minConfidenceForAB > 1) {
    errors.push({
      field: 'minConfidenceForAB',
      message: 'Minimum confidence must be between 0.00 and 1.00.',
    });
  }
  return errors;
}

export function rescoreProspect(
  prospect: Prospect,
  config: ScoringConfig
): {
  score: number;
  tier: ProspectTier;
  provisional: boolean;
  dimensions: Prospect['dimensions'];
  sortKey: number;
} {
  const ruleWeightMap = new Map(config.rules.map((r) => [r.ruleKey, r]));
  const raw = { fit: 0, signal: 0, reachability: 0, timing: 0 };

  for (const hit of prospect.ruleHits) {
    const cfgRule = ruleWeightMap.get(hit.ruleKey);
    if (cfgRule && !cfgRule.enabled) continue;
    const basePoints = cfgRule ? cfgRule.points : hit.points;
    const decayMult =
      hit.decayClass === 'stale'
        ? config.freshnessDecayDays.staleMultiplier
        : hit.decayClass === 'aging'
          ? config.freshnessDecayDays.agingMultiplier
          : 1;
    raw[hit.dimension] += Math.round(basePoints * decayMult);
  }

  const dimensions = {
    fit: Math.min(config.dimensionCaps.fit, Math.max(0, raw.fit)),
    signal: Math.min(config.dimensionCaps.signal, Math.max(0, raw.signal)),
    reachability: Math.min(config.dimensionCaps.reachability, Math.max(0, raw.reachability)),
    timing: Math.min(config.dimensionCaps.timing, Math.max(0, raw.timing)),
  };

  const score = Math.min(
    100,
    Math.max(0, dimensions.fit + dimensions.signal + dimensions.reachability + dimensions.timing)
  );

  let tier: ProspectTier = 'X';
  if (prospect.dncState === 'clear') {
    if (score >= config.tierThresholds.A) tier = 'A';
    else if (score >= config.tierThresholds.B) tier = 'B';
    else if (score >= config.tierThresholds.C) tier = 'C';
    else if (score >= config.tierThresholds.D) tier = 'D';
    else tier = 'X';
  }

  const lowConfidenceAB =
    (tier === 'A' || tier === 'B') && prospect.confidence < config.minConfidenceForAB;
  const unverifiedWebsiteA = tier === 'A' && prospect.websiteStatus === 'unverified';
  const provisional = tier === 'A' ? lowConfidenceAB || unverifiedWebsiteA : lowConfidenceAB;

  const sortKey =
    score + (prospect.lane === 'verify' ? config.queueVerifyBoost : 0);

  return { score, tier, provisional, dimensions, sortKey };
}

export interface ImpactPreviewResult {
  matrix: Record<ProspectTier, Record<ProspectTier, number>>;
  topMovers: {
    prospectId: string;
    businessName: string;
    oldScore: number;
    newScore: number;
    oldTier: ProspectTier;
    newTier: ProspectTier;
    delta: number;
  }[];
  changedCount: number;
}

const TIERS: ProspectTier[] = ['A', 'B', 'C', 'D', 'X'];

export function previewScoringImpact(
  prospects: Prospect[],
  nextConfig: ScoringConfig
): ImpactPreviewResult {
  const matrix = Object.fromEntries(
    TIERS.map((from) => [
      from,
      Object.fromEntries(TIERS.map((to) => [to, 0])) as Record<ProspectTier, number>,
    ])
  ) as Record<ProspectTier, Record<ProspectTier, number>>;

  const movers: ImpactPreviewResult['topMovers'] = [];
  let changedCount = 0;

  for (const p of prospects) {
    if (p.country !== nextConfig.country) continue;
    const next = rescoreProspect(p, nextConfig);
    matrix[p.tier][next.tier] += 1;
    const delta = next.score - p.score;
    if (delta !== 0 || next.tier !== p.tier) {
      changedCount += 1;
    }
    movers.push({
      prospectId: p.id,
      businessName: p.businessName,
      oldScore: p.score,
      newScore: next.score,
      oldTier: p.tier,
      newTier: next.tier,
      delta,
    });
  }

  movers.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

  return {
    matrix,
    topMovers: movers.slice(0, 20),
    changedCount,
  };
}

export function isSenderIdentityComplete(sender: SenderIdentity): boolean {
  return Boolean(
    sender.fromName.trim() &&
      sender.fromEmail.includes('@') &&
      sender.replyToEmail.includes('@') &&
      sender.physicalAddress.trim().length >= 8 &&
      sender.spfVerified &&
      sender.dkimVerified &&
      sender.dmarcPolicy !== 'none'
  );
}

export interface ReadinessItem {
  key: 'sources' | 'legal' | 'sender' | 'scoring' | 'kill_switch';
  passed: boolean;
  detail: string;
}

export function computeCountryReadiness(
  countryState: CountrySettingsState,
  sources: LeadBotSource[],
  scoringConfigs: ScoringConfig[],
  killSwitchActive: boolean
): ReadinessItem[] {
  const countrySources = sources.filter((s) => s.country === countryState.country && s.enabled);
  const activeScoring = scoringConfigs.find(
    (c) => c.country === countryState.country && c.active
  );
  const senderComplete = isSenderIdentityComplete(countryState.senderIdentity);

  return [
    {
      key: 'sources',
      passed: countrySources.length > 0,
      detail: `${countrySources.length} enabled`,
    },
    {
      key: 'legal',
      passed: countryState.legalReviewApproved,
      detail: countryState.legalReviewApproved
        ? `Approved ${countryState.legalReviewDate ?? ''}`.trim()
        : 'Missing review',
    },
    {
      key: 'sender',
      passed: senderComplete,
      detail: senderComplete ? countryState.senderIdentity.fromEmail : 'Incomplete identity / DKIM',
    },
    {
      key: 'scoring',
      passed: Boolean(activeScoring),
      detail: activeScoring ? `v${activeScoring.version} active` : 'None active',
    },
    {
      key: 'kill_switch',
      passed: !killSwitchActive,
      detail: killSwitchActive ? 'Active (paused)' : 'Off',
    },
  ];
}

const PERSONAL_PREFIXES = new Set([
  'taro',
  'hanako',
  'kenji',
  'yuki',
  'john',
  'jane',
  'alex',
  'mike',
  'sato',
  'suzuki',
  'takahashi',
  'tanaka',
  'yamada',
  'mueller',
  'schmidt',
]);

const ROLE_ALLOWLIST = new Set([
  'info',
  'contact',
  'support',
  'security',
  'sec',
  'it',
  'admin',
  'sysadmin',
  'sales',
  'hello',
  'inquiry',
  'inquiries',
  'office',
  'ops',
  'legal',
  'privacy',
  'press',
  'webmaster',
  'general',
  'corp',
  'team',
]);

export function isPersonalNameLikeLocalPart(email: string): boolean {
  const trimmed = email.trim().toLowerCase();
  const at = trimmed.indexOf('@');
  if (at <= 0) return true;
  const local = trimmed.slice(0, at);
  if (ROLE_ALLOWLIST.has(local)) return false;
  if (local.includes('.') || local.includes('_') || local.includes('-')) return true;
  if (PERSONAL_PREFIXES.has(local)) return true;
  return false;
}

export function renderEmailTemplate(
  template: string,
  prospect: Prospect,
  sender: SenderIdentity,
  locale: 'ja' | 'en',
  optoutUrl = `https://mirailab.jp/u/tok-${prospect.id}`
): string {
  const primaryContact = prospect.contacts[0];
  const salutation =
    primaryContact?.salutation ||
    (locale === 'ja' ? `${prospect.businessName} 御中` : `Team at ${prospect.businessName}`);
  const observation =
    locale === 'ja' ? prospect.observationSentence.ja : prospect.observationSentence.en;

  const replacements: Record<string, string> = {
    '{{business.name}}': prospect.businessName,
    '{{business.domain}}': prospect.domain || prospect.websiteUrl,
    '{{business.region}}': prospect.region,
    '{{contact.salutation}}': salutation,
    '{{observation.sentence}}': observation,
    '{{sender.name}}': sender.fromName,
    '{{sender.email}}': sender.fromEmail,
    '{{sender.address}}': sender.physicalAddress,
    '{{optout_url}}': optoutUrl,
  };

  let out = template;
  for (const [token, value] of Object.entries(replacements)) {
    out = out.split(token).join(value);
  }
  return out;
}

export function lintCampaignTemplate(subject: string, body: string): {
  ok: boolean;
  warnings: string[];
  errors: string[];
} {
  const warnings: string[] = [];
  const errors: string[] = [];

  if (!subject.trim()) {
    errors.push('Subject line cannot be empty.');
  }
  if (!body.includes('{{optout_url}}')) {
    errors.push('Template body must include {{optout_url}} for compliance.');
  }
  if (!body.includes('{{sender.address}}')) {
    warnings.push('Recommend including {{sender.address}} physical footer.');
  }
  const unresolved = body.match(/\{\{[^}]+\}\}/g) ?? [];
  const known = new Set([
    '{{business.name}}',
    '{{business.domain}}',
    '{{business.region}}',
    '{{contact.salutation}}',
    '{{observation.sentence}}',
    '{{sender.name}}',
    '{{sender.email}}',
    '{{sender.address}}',
    '{{optout_url}}',
  ]);
  for (const tok of unresolved) {
    if (!known.has(tok)) {
      errors.push(`Unknown merge token ${tok}`);
    }
  }
  if (/guarantee|100% free|urgent action required/i.test(`${subject} ${body}`)) {
    warnings.push('Spam-trigger phrasing detected; keep tone factual and concise.');
  }

  return { ok: errors.length === 0, warnings, errors };
}

export function buildRawEml(params: {
  fromName: string;
  fromEmail: string;
  toEmail: string;
  replyTo: string;
  subject: string;
  body: string;
  optoutUrl: string;
  messageId: string;
  sentAt: string;
}): string {
  return [
    `From: ${params.fromName} <${params.fromEmail}>`,
    `To: ${params.toEmail}`,
    `Reply-To: ${params.replyTo}`,
    `Subject: ${params.subject}`,
    `Date: ${params.sentAt}`,
    `Message-ID: <${params.messageId}@mirailab.jp>`,
    `List-Unsubscribe: <${params.optoutUrl}>`,
    `List-Unsubscribe-Post: List-Unsubscribe=One-Click`,
    `MIME-Version: 1.0`,
    `Content-Type: text/plain; charset=UTF-8`,
    '',
    params.body,
  ].join('\n');
}

export function evaluateCampaignAudience(
  prospects: Prospect[],
  filters: Campaign['filters'],
  country: Campaign['country']
): {
  eligible: Prospect[];
  excluded: {
    dncOrUnsubscribed: number;
    belowTier: number;
    unverifiedWebsite: number;
    regionOrSegment: number;
  };
} {
  const rank: Record<ProspectTier, number> = { A: 4, B: 3, C: 2, D: 1, X: 0 };
  const minRank = rank[filters.minTier];
  const eligible: Prospect[] = [];
  const excluded = {
    dncOrUnsubscribed: 0,
    belowTier: 0,
    unverifiedWebsite: 0,
    regionOrSegment: 0,
  };

  for (const p of prospects) {
    if (p.country !== country) continue;
    if (p.dncState !== 'clear') {
      excluded.dncOrUnsubscribed += 1;
      continue;
    }
    if (rank[p.tier] < minRank) {
      excluded.belowTier += 1;
      continue;
    }
    if (filters.requireVerifiedWebsite && p.websiteStatus !== 'verified') {
      excluded.unverifiedWebsite += 1;
      continue;
    }
    if (
      (filters.segments.length > 0 && !filters.segments.includes(p.segment)) ||
      (filters.regions.length > 0 && !filters.regions.includes(p.region))
    ) {
      excluded.regionOrSegment += 1;
      continue;
    }
    if (p.contacts.length === 0) {
      excluded.belowTier += 1;
      continue;
    }
    eligible.push(p);
  }

  return { eligible, excluded };
}
