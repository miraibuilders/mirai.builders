#!/usr/bin/env node
/**
 * MIRAI Lab Lead Bot — Auto-initialization Script
 * 
 * Runs on first deploy to set up:
 * 1. Country profiles (JP, DE, US)
 * 2. Source definitions with terms snapshots
 * 3. Sender identity placeholders
 * 4. Default scoring config
 * 5. DNC table ready
 * 
 * Safe to run multiple times (idempotent).
 */

import { db } from '../db';
import {
  lbCountryProfiles,
  lbSources,
  lbSourceTermsSnapshots,
  lbSenderIdentities,
  lbScoringConfigs,
  lbAppSettings,
  lbTemplates,
  lbSequences,
  lbSequenceSteps,
} from '../db/schema/leadbot';
import { eq, and, sql } from 'drizzle-orm';

const JAPAN = 'JP';
const GERMANY = 'DE';
const UNITED_STATES = 'US';

async function main() {
  console.log('🚀 MIRAI Lab Lead Bot — Auto-initialization starting...');

  // ============================================================================
  // 1. Country Profiles
  // ============================================================================
  console.log('📋 Setting up country profiles...');

  const jpProfile = {
    regions: {
      primary: ['JP-13', 'JP-14', 'JP-11', 'JP-12'],
      secondary: ['JP-27', 'JP-26', 'JP-28', 'JP-23', 'JP-40'],
    },
    segments: [
      { key: 'clinic', tier: 'primary', label: { ja: '医療機関（診療所・歯科）', en: 'Clinics (medical/dental)' } },
      { key: 'tax_labour', tier: 'primary', label: { ja: '税理士・社労士事務所', en: 'Tax / labour consultant offices' } },
      { key: 'auto_shop', tier: 'primary', label: { ja: '自動車整備・販売', en: 'Auto repair / dealers' } },
      { key: 'inbound_tourism', tier: 'primary', label: { ja: 'インバウンド観光事業者', en: 'Inbound-tourism operators' } },
      { key: 'small_manufacturer', tier: 'primary', label: { ja: '小規模製造業', en: 'Small manufacturers' }, employees_max: 100 },
      { key: 'foreign_owned_smb', tier: 'primary', entity_level_only: true, label: { ja: '外資系・外国人経営の小規模事業者', en: 'Foreign-owned SMBs' } },
      { key: 'wholesaler', tier: 'secondary', label: { ja: '卸売業', en: 'Wholesalers' } },
    ],
    emailPolicy: {
      cold_b2b_email: 'allowed_with_exception',
      allowed_bases: ['opt_in_explicit', 'business_card', 'existing_relationship', 'published_business_address'],
      automation_allowed: true,
    },
  };

  const deProfile = {
    regions: { primary: ['DE-BE', 'DE-BY', 'DE-NW'], secondary: [] },
    segments: [
      { key: 'manufacturing', tier: 'primary', label: { ja: '製造業', en: 'Manufacturing' } },
      { key: 'professional_office', tier: 'primary', label: { ja: '専門事務所', en: 'Professional offices' } },
      { key: 'saas_b2b', tier: 'primary', label: { ja: 'SaaS B2B', en: 'SaaS B2B' } },
    ],
    emailPolicy: {
      cold_b2b_email: 'consent_required',
      allowed_bases: ['opt_in_explicit', 'existing_relationship'],
      automation_allowed: false,
    },
  };

  const usProfile = {
    regions: { primary: ['US-CA', 'US-NY', 'US-TX'], secondary: [] },
    segments: [
      { key: 'manufacturing', tier: 'primary', label: { ja: '製造業', en: 'Manufacturing' } },
      { key: 'professional_office', tier: 'primary', label: { ja: '専門事務所', en: 'Professional offices' } },
      { key: 'saas_b2b', tier: 'primary', label: { ja: 'SaaS B2B', en: 'SaaS B2B' } },
    ],
    emailPolicy: {
      cold_b2b_email: 'allowed_opt_out',
      allowed_bases: ['opt_in_explicit', 'business_card', 'existing_relationship', 'legitimate_interest_b2b'],
      automation_allowed: true,
    },
  };

  for (const [code, profile] of [
    [JAPAN, jpProfile],
    [GERMANY, deProfile],
    [UNITED_STATES, usProfile],
  ]) {
    const legalReview = code === JAPAN ? {
      countryCode: 'JP',
      reviewedAt: new Date().toISOString(),
      basis: 'JP B2B outreach with opt-out, published business contact context, and DNC enforcement',
      notes: 'Keep EMAIL_TRANSPORT=dry_run and LEADBOT_ALLOW_LIVE_SEND=0 until legal/ops sign-off.',
    } : {};
    await db.insert(lbCountryProfiles).values({
      countryCode: code,
      name: code === JAPAN ? 'Japan' : code === GERMANY ? 'Germany' : 'United States',
      enabled: code === JAPAN, // Only JP enabled by default
      defaultLocale: code === JAPAN ? 'ja' : 'en',
      timezone: code === JAPAN ? 'Asia/Tokyo' : code === GERMANY ? 'Europe/Berlin' : 'America/New_York',
      profile: profile,
      profileVersion: 1,
      legalReview,
    }).onConflictDoNothing();
  }
  console.log('✓ Country profiles created');

  // ============================================================================
  // 2. Source Definitions (Japan)
  // ============================================================================
  console.log('📊 Setting up source definitions...');

  const sources = [
    {
      id: 'jp_nta_houjin',
      countryCode: JAPAN,
      category: 'registry',
      name: 'NTA 法人番号公表サイト',
      adapterKey: 'ntaHoujin',
      mode: 'api',
      status: 'needs_review',
      priority: 90,
      licence: 'Public Domain / NTA Open API Terms',
      licenceUrl: 'https://www.houjin-bangou.nta.go.jp/',
      attributionText: '国税庁法人番号公表サイト',
      termsUrl: 'https://www.houjin-bangou.nta.go.jp/',
      rateLimitRps: '1.000',
      dailyQuota: 5000,
      monthlyBudgetJpy: 0,
      evaluation: {
        criteria: { C1: 3, C2: 3, C3: 2, C4: 3, C5: 3, C6: 3, C7: 3, C8: 3 },
        weights: { C1: 3, C2: 2, C3: 2, C4: 3, C5: 3, C6: 1, C7: 1, C8: 3 },
        gates: { G1: true, G2: true, G3: true, G4: true },
        score: 100,
        decision: 'needs_counsel',
        evaluated_by: 'system',
        evaluated_at: new Date().toISOString(),
      },
    },
    {
      id: 'jp_gbizinfo',
      countryCode: JAPAN,
      category: 'registry',
      name: 'gBizINFO (METI Open API)',
      adapterKey: 'gbizinfo',
      mode: 'api',
      status: 'needs_review',
      priority: 80,
      licence: 'CC-BY-4.0',
      licenceUrl: 'https://info.gbiz.go.jp/',
      attributionText: '経済産業省 gBizINFO API (CC BY 4.0)',
      termsUrl: 'https://info.gbiz.go.jp/hojin/',
      rateLimitRps: '1.000',
      dailyQuota: 3000,
      monthlyBudgetJpy: 0,
      evaluation: {
        criteria: { C1: 3, C2: 2, C3: 3, C4: 2, C5: 3, C6: 2, C7: 3, C8: 2 },
        weights: { C1: 3, C2: 2, C3: 2, C4: 3, C5: 3, C6: 1, C7: 1, C8: 3 },
        gates: { G1: true, G2: true, G3: true, G4: true },
        score: 85,
        decision: 'needs_counsel',
        evaluated_by: 'system',
        evaluated_at: new Date().toISOString(),
      },
    },
    {
      id: 'jp_mhlw_medical',
      countryCode: JAPAN,
      category: 'registry',
      name: 'MHLW 医療情報ネット オープンデータ',
      adapterKey: 'mhlwOpenData',
      mode: 'bulk_file',
      status: 'needs_review',
      priority: 80,
      licence: 'CC BY 4.0',
      licenceUrl: 'https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/iryou/newpage_43373.html',
      attributionText: '厚生労働省 医療情報ネット (CC BY 4.0)',
      termsUrl: 'https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/iryou/newpage_43373.html',
      rateLimitRps: '0.500',
      dailyQuota: 10000,
      monthlyBudgetJpy: 0,
      evaluation: {
        criteria: { C1: 3, C2: 2, C3: 3, C4: 3, C5: 3, C6: 3, C7: 3, C8: 3 },
        weights: { C1: 3, C2: 2, C3: 2, C4: 3, C5: 3, C6: 1, C7: 1, C8: 3 },
        gates: { G1: true, G2: true, G3: true, G4: true },
        score: 95,
        decision: 'needs_counsel',
        evaluated_by: 'system',
        evaluated_at: new Date().toISOString(),
      },
    },
    {
      id: 'jp_overture',
      countryCode: JAPAN,
      category: 'mapping',
      name: 'Overture Maps Places',
      adapterKey: 'overture',
      mode: 'bulk_file',
      status: 'needs_review',
      priority: 50,
      licence: 'CDLA-Permissive-2.0 / Apache-2.0',
      licenceUrl: 'https://docs.overturemaps.org/',
      attributionText: 'Overture Maps (CDLA-Permissive-2.0)',
      termsUrl: 'https://docs.overturemaps.org/guides/places/',
      rateLimitRps: '0.000',
      dailyQuota: 0,
      monthlyBudgetJpy: 0,
      evaluation: {
        criteria: { C1: 2, C2: 2, C3: 3, C4: 2, C5: 3, C6: 3, C7: 3, C8: 2 },
        weights: { C1: 3, C2: 2, C3: 2, C4: 3, C5: 3, C6: 1, C7: 1, C8: 3 },
        gates: { G1: true, G2: true, G3: true, G4: true },
        score: 80,
        decision: 'needs_counsel',
        evaluated_by: 'system',
        evaluated_at: new Date().toISOString(),
      },
    },
    {
      id: 'jp_osm',
      countryCode: JAPAN,
      category: 'mapping',
      name: 'OpenStreetMap (Geofabrik Japan)',
      adapterKey: 'osm',
      mode: 'bulk_file',
      status: 'needs_review',
      priority: 50,
      licence: 'ODbL (attribution, share-alike internal)',
      licenceUrl: 'https://www.openstreetmap.org/copyright',
      attributionText: 'OpenStreetMap contributors (ODbL)',
      termsUrl: 'https://www.openstreetmap.org/copyright',
      rateLimitRps: '0.000',
      dailyQuota: 0,
      monthlyBudgetJpy: 0,
      evaluation: {
        criteria: { C1: 2, C2: 3, C3: 2, C4: 2, C5: 2, C6: 3, C7: 3, C8: 2 },
        weights: { C1: 3, C2: 2, C3: 2, C4: 3, C5: 3, C6: 1, C7: 1, C8: 3 },
        gates: { G1: true, G2: true, G3: true, G4: true },
        score: 75,
        decision: 'needs_counsel',
        evaluated_by: 'system',
        evaluated_at: new Date().toISOString(),
      },
    },
    {
      id: 'jp_csv_import',
      countryCode: JAPAN,
      category: 'import',
      name: 'Manual Trade Directory CSV',
      adapterKey: 'manualCsv',
      mode: 'manual_import',
      status: 'needs_review',
      priority: 40,
      licence: 'Operator Verified CSV',
      licenceUrl: null,
      attributionText: 'Operator-uploaded CSV',
      termsUrl: null,
      rateLimitRps: null,
      dailyQuota: 1000,
      monthlyBudgetJpy: 0,
      evaluation: {
        criteria: { C1: 2, C2: 2, C3: 2, C4: 2, C5: 2, C6: 3, C7: 3, C8: 2 },
        weights: { C1: 3, C2: 2, C3: 2, C4: 3, C5: 3, C6: 1, C7: 1, C8: 3 },
        gates: { G1: true, G2: true, G3: true, G4: true },
        score: 60,
        decision: 'needs_counsel',
        evaluated_by: 'system',
        evaluated_at: new Date().toISOString(),
      },
    },
  ];

  for (const source of sources) {
    await db.insert(lbSources).values(source).onConflictDoNothing();
  }
  console.log(`✓ ${sources.length} source definitions created`);

  // ============================================================================
  // 3. Terms Snapshots (placeholder)
  // ============================================================================
  console.log('📄 Creating terms snapshot placeholders...');
  const now = new Date();
  for (const source of sources) {
    await db.insert(lbSourceTermsSnapshots).values({
      sourceId: source.id,
      fetchedAt: now,
      url: source.termsUrl || `https://mirai.builders/terms/${source.id}`,
      contentHash: 'pending_review',
      contentText: 'Terms snapshot pending admin review',
      httpStatus: null,
      decision: 'needs_counsel',
      reviewedBy: null,
      reviewedAt: null,
      notes: 'Auto-generated placeholder. Admin must review and approve before enabling source.',
    }).onConflictDoNothing();
  }
  console.log('✓ Terms snapshots created');

  // ============================================================================
  // 4. Sender Identity Placeholder (JP)
  // ============================================================================
  console.log('📮 Creating sender identity placeholder...');
  await db.insert(lbSenderIdentities).values({
    countryCode: JAPAN,
    label: 'MIRAI Lab JP Default',
    fromName: 'MIRAI Lab',
    fromEmail: '',
    replyTo: '',
    legalName: '',
    postalAddress: '',
    contactPhone: '',
    complaintsContact: '',
    optoutEmail: 'privacy@mirai.builders',
    transport: 'dry_run',
    smtpSecretRef: null,
    imapSecretRef: null,
    spfOk: false,
    dkimOk: false,
    dmarcOk: false,
    authCheckedAt: null,
    dailyCap: 30,
    status: 'draft',
  }).onConflictDoNothing();
  console.log('✓ Sender identity placeholder created (incomplete — needs legal name, postal address, SPF/DKIM/DMARC)');

  // ============================================================================
  // 4b. Draft template + sequence (activate after legal review)
  // ============================================================================
  console.log('🧩 Creating draft template + sequence...');
  const senderRow = (
    await db.select().from(lbSenderIdentities).where(eq(lbSenderIdentities.countryCode, JAPAN)).limit(1)
  )[0];

  const existingTemplate = (
    await db
      .select()
      .from(lbTemplates)
      .where(and(eq(lbTemplates.countryCode, JAPAN), eq(lbTemplates.name, 'jp_default_initial')))
      .limit(1)
  )[0];

  let templateId = existingTemplate?.id;
  if (!existingTemplate) {
    const [template] = await db
      .insert(lbTemplates)
      .values({
        countryCode: JAPAN,
        language: 'ja',
        name: 'jp_default_initial',
        channel: 'email',
        subject: '{{business.name}} 御中',
        bodyText:
          '{{business.name}} 御中\n\n{{observation.sentence}}\n\n' +
          '本メールは公開情報をもとに、事業者様向けに一度だけお送りしています。\n' +
          'ご不要の場合は {{optout_url}} から配信停止をご依頼ください。\n\n' +
          '{{sender.name}}\n{{sender.email}}',
        requiredTokens: ['{{business.name}}', '{{observation.sentence}}', '{{optout_url}}', '{{sender.name}}', '{{sender.email}}'],
        version: 1,
        status: 'draft',
        contentHash: 'seed-jp-default-initial-v1',
      })
      .returning();
    templateId = template.id;
  }

  if (senderRow) {
    const existingSequence = (
      await db
        .select()
        .from(lbSequences)
        .where(and(eq(lbSequences.countryCode, JAPAN), eq(lbSequences.name, 'jp_default_sequence')))
        .limit(1)
    )[0];

    let sequenceId = existingSequence?.id;
    if (!existingSequence) {
      const [sequence] = await db
        .insert(lbSequences)
        .values({
          countryCode: JAPAN,
          name: 'jp_default_sequence',
          status: 'draft',
          senderIdentityId: senderRow.id,
          targeting: {},
          allowedBases: ['published_business_address'],
          sendWindow: {},
          dailyCap: 30,
          perDomainDailyCap: 1,
          maxTouches90d: 3,
          stopOnReply: true,
          tracking: {},
          autoSend: false,
          autoSendScope: 'followups_only',
          policyVersion: 1,
          createdBy: 'system',
        })
        .returning();
      sequenceId = sequence.id;
    }

    const existingStep = (
      await db
        .select()
        .from(lbSequenceSteps)
        .where(and(eq(lbSequenceSteps.sequenceId, sequenceId), eq(lbSequenceSteps.stepIndex, 1)))
        .limit(1)
    )[0];

    if (!existingStep) {
      await db.insert(lbSequenceSteps).values({
        sequenceId,
        stepIndex: 1,
        channel: 'email',
        delayBusinessDays: 0,
        templateId,
      });
    }
  }
  console.log('✓ Draft template + sequence created (activate after legal review)');

  // ============================================================================
  // 5. Default Scoring Config (JP)
  // ============================================================================
  console.log('📊 Creating default scoring config...');
  const defaultConfig = {
    schema_version: 1,
    name: 'jp_default_v1',
    country_code: 'JP',
    legacy_compat: {
      technical_decay: 'need',
      segment_fit: 'fit',
      reachability: 'reach',
      website_presence: 'folded_into_need',
      size: 'size',
    },
    dimensions: {
      need: { cap: 40, label: 'Service need (web/IT absent, broken or neglected)' },
      fit: { cap: 25, label: 'Segment and region fit' },
      reach: { cap: 20, label: 'Reachability' },
      timing: { cap: 10, label: 'Timing and momentum' },
      size: { cap: 5, label: 'Size sweet spot' },
    },
    rules: [
      { code: 'N01', dim: 'need', label: 'No website (verified)', points: 40, enabled: true },
      { code: 'N02', dim: 'need', label: 'Website dead', points: 38, enabled: true },
      { code: 'N03', dim: 'need', label: 'Website parked', points: 34, enabled: true },
      { code: 'N04', dim: 'need', label: 'Social page only', points: 32, enabled: true },
      { code: 'F01', dim: 'fit', label: 'Primary segment', points: 16, enabled: true },
      { code: 'F02', dim: 'fit', label: 'Secondary segment', points: 8, enabled: true },
      { code: 'F03', dim: 'fit', label: 'Primary region', points: 6, enabled: true },
      { code: 'E01', dim: 'reach', label: 'Published business email', points: 10, enabled: true },
      { code: 'E02', dim: 'reach', label: 'Business phone', points: 5, enabled: true },
      { code: 'S01', dim: 'size', label: '5–50 employees', points: 5, enabled: true },
    ],
    gates: ['DNC', 'CLOSED_OR_DISSOLVED', 'INDUSTRY_BLOCKLIST', 'EXISTING_CUSTOMER', 'REJECTED_WITHIN_365D'],
    penalties: [],
    freshness: {
      classes: {
        web_check: { grace_days: 30, expire_days: 180, floor: 0.40 },
        registry: { grace_days: 360, expire_days: 720, floor: 0.50 },
        map: { grace_days: 180, expire_days: 540, floor: 0.50 },
        hiring: { grace_days: 14, expire_days: 90, floor: 0.30 },
        operator: { grace_days: 365, expire_days: 1095, floor: 0.70 },
      },
    },
    tiers: [
      { code: 'A', label: 'Contact now', min: 80 },
      { code: 'B', label: 'Strong', min: 60 },
      { code: 'C', label: 'Nurture', min: 40 },
      { code: 'D', label: 'Park', min: 0 },
    ],
    min_confidence_for_AB: 0.60,
    queue_boost: [{ test: { fact: 'web.status', eq: 'no_site' }, boost: 5 }],
    tech_eol: [
      { tech: 'php', lt: '8.2' },
      { tech: 'wordpress', lt: '6.6' },
      { tech: 'jquery', lt: '3.5' },
      { tech: 'bootstrap', lt: '4.0' },
    ],
  };

  await db.insert(lbScoringConfigs).values({
    countryCode: JAPAN,
    name: 'jp_default_v1',
    version: 1,
    status: 'draft',
    config: defaultConfig,
    changeNote: 'Initial default scoring config (auto-created)',
    createdBy: 'system',
  }).onConflictDoNothing();
  console.log('✓ Default scoring config created (draft — activate via admin)');

  // ============================================================================
  // 6. App Settings
  // ============================================================================
  console.log('⚙️  Setting up app settings...');
  await db.insert(lbAppSettings).values({
    scope: 'global',
    key: 'email',
    value: { kill_switch: false },
    updatedBy: 'system',
  }).onConflictDoNothing();

  await db.insert(lbAppSettings).values({
    scope: JAPAN,
    key: 'readiness',
    value: {
      sources_enabled: 0,
      legal_review: false,
      sender_identity: false,
      scoring_config_active: false,
      kill_switch: false,
    },
    updatedBy: 'system',
  }).onConflictDoNothing();
  console.log('✓ App settings created');

  // ============================================================================
  // Done
  // ============================================================================
  console.log('');
  console.log('╔═══════════════════════════════════════════════════════════════════╗');
  console.log('║  MIRAI Lab Lead Bot — Initialization Complete                    ║');
  console.log('╠═══════════════════════════════════════════════════════════════════╣');
  console.log('║  Next steps (manual):                                            ║');
  console.log('║  1. Set sender identity (legal name, postal address) via UI      ║');
  console.log('║  2. Record legal_review for JP country profile                   ║');
  console.log('║  3. Approve terms and enable sources one at a time               ║');
  console.log('║  4. Activate default scoring config                              ║');
  console.log('║  5. Run discovery runs to populate prospects                     ║');
  console.log('╚═══════════════════════════════════════════════════════════════════╝');
  console.log('');

  process.exit(0);
}

main().catch((err) => {
  console.error('❌ Initialization failed:', err);
  process.exit(1);
});
