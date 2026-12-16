import type {
  CountryCode,
  LeadBotWorkspaceState,
  ScoringConfig,
  SenderIdentity,
} from './types';

function emptySender(country: CountryCode, fromName: string): SenderIdentity {
  return {
    country,
    fromName,
    fromEmail: '',
    replyToEmail: '',
    physicalAddress: '',
    spfVerified: false,
    dkimVerified: false,
    dmarcPolicy: 'none',
    complete: false,
  };
}

function emptyScoringConfig(country: CountryCode): ScoringConfig {
  return {
    version: 1,
    country,
    active: false,
    activatedAt: null,
    dimensionCaps: { fit: 35, signal: 30, reachability: 20, timing: 15 },
    tierThresholds: { A: 84, B: 68, C: 50, D: 32 },
    minConfidenceForAB: 0.72,
    freshnessDecayDays: {
      agingStart: 30,
      staleStart: 90,
      agingMultiplier: 0.8,
      staleMultiplier: 0.5,
    },
    allowedRegions: [],
    allowedSegments: [],
    queueVerifyBoost: 12,
    rules: [],
  };
}

export function createInitialLeadBotState(): LeadBotWorkspaceState {
  return {
    activeCountry: 'JP',
    killSwitchActive: true,
    killSwitchReason: 'Default safe state: enable only after legal/ops review.',
    countrySettings: {
      JP: {
        country: 'JP',
        legalReviewApproved: false,
        legalReviewDate: null,
        legalReviewNote: 'Blocked until JP legal/ops review is completed and source terms are approved.',
        emailBlocked: true,
        retentionDaysProspect: 365,
        retentionDaysSendLog: 730,
        retentionDaysSuppression: 1825,
        senderIdentity: emptySender('JP', 'MIRAI Lab'),
      },
      DE: {
        country: 'DE',
        legalReviewApproved: false,
        legalReviewDate: null,
        legalReviewNote: 'Pending legal sign-off before activation.',
        emailBlocked: true,
        retentionDaysProspect: 180,
        retentionDaysSendLog: 365,
        retentionDaysSuppression: 1825,
        senderIdentity: emptySender('DE', 'MIRAI Lab Europe Desk'),
      },
      US: {
        country: 'US',
        legalReviewApproved: false,
        legalReviewDate: null,
        legalReviewNote: 'Pending legal sign-off before activation.',
        emailBlocked: true,
        retentionDaysProspect: 365,
        retentionDaysSendLog: 730,
        retentionDaysSuppression: 1825,
        senderIdentity: emptySender('US', 'MIRAI Lab North America'),
      },
    },
    sources: [],
    runs: [],
    scoringConfigs: [
      emptyScoringConfig('JP'),
      emptyScoringConfig('DE'),
      emptyScoringConfig('US'),
    ],
    prospects: [],
    campaigns: [],
    messages: [],
    dncHashes: [],
    privacyRequests: [],
    publicTokens: [],
  };
}
