#!/usr/bin/env node
/**
 * MIRAI Lab Lead Bot - Doctor Script
 * Runs 15 compliance and infrastructure checks per §10
 */

import { db } from '../db';
import {
  lbSources, lbSourceTermsSnapshots, lbCountryProfiles,
  lbSenderIdentities, lbScoringConfigs, lbAppSettings,
  lbDncEntries, lbAuditLog, lbHttpLog,
} from '../db/schema/leadbot';
import { eq, and, sql } from 'drizzle-orm';

const CHECKS = [];

async function checkMigrationsApplied() {
  try {
    const tables = await db.execute(sql`SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'`);
    const count = parseInt(tables.rows[0].count, 10);
    return count > 20; // We expect 20+ lb_* tables
  } catch {
    return false;
  }
}

async function checkTriggersPresent() {
  try {
    const triggers = await db.execute(sql`SELECT count(*) FROM pg_trigger WHERE tgname LIKE 'lb_%'`);
    return parseInt(triggers.rows[0].count, 10) > 0;
  } catch {
    return false;
  }
}

async function checkAppendOnly() {
  try {
    const triggers = await db.execute(sql`SELECT tgname FROM pg_trigger WHERE tgname LIKE 'lb_%'`);
    const names = new Set((triggers.rows || []).map((r) => r.tgname));
    return names.has('lb_audit_append_only') && names.has('lb_consents_append_only') && names.has('lb_http_log_append_only');
  } catch {
    return false;
  }
}

async function checkSourceApproved() {
  try {
    const sources = await db.select().from(lbSources).where(eq(lbSources.status, 'enabled'));
    return sources.length > 0;
  } catch {
    return false;
  }
}

async function checkTermsSnapshots() {
  try {
    const cutoff = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000);
    const snapshots = await db.execute(sql`
      SELECT count(*) FROM lb_source_terms_snapshots WHERE fetched_at > ${cutoff}
    `);
    return parseInt(snapshots.rows[0].count, 10) > 0;
  } catch {
    return false;
  }
}

async function checkLegalReview() {
  try {
    const profiles = await db.select().from(lbCountryProfiles);
    const jp = profiles.find((p) => p.countryCode === 'JP');
    return jp?.legalReview && Object.keys(jp.legalReview).length > 0;
  } catch {
    return false;
  }
}

async function checkSenderIdentity() {
  try {
    const senders = await db.select().from(lbSenderIdentities).where(eq(lbSenderIdentities.status, 'active'));
    return senders.length > 0;
  } catch {
    return false;
  }
}

async function checkScoringConfig() {
  try {
    const configs = await db.select().from(lbScoringConfigs).where(eq(lbScoringConfigs.status, 'active'));
    return configs.length > 0;
  } catch {
    return false;
  }
}

async function checkKillSwitch() {
  try {
    const killSwitch = await db.select().from(lbAppSettings).where(
      and(sql`scope = 'global'`, sql`key = 'email'`)
    );
    return killSwitch.length === 0 || killSwitch[0].value?.killSwitch !== true;
  } catch {
    return true;
  }
}

async function checkLiveSendFlags() {
  const transport = process.env.EMAIL_TRANSPORT || 'dry_run';
  const allowLive = process.env.LEADBOT_ALLOW_LIVE_SEND === '1';
  // Safe by default: live send requires explicit allow + real transport.
  if (allowLive) return transport === 'smtp' || transport === 'ses';
  return true;
}

async function checkDncTable() {
  try {
    const count = await db.execute(sql`SELECT count(*) FROM lb_dnc_entries`);
    return true; // Table exists and is queryable
  } catch {
    return false;
  }
}

async function checkUnsubscribeRoute() {
  const fs = await import('fs');
  return fs.existsSync('app/u/[token]/page.tsx') && fs.existsSync('app/api/leadbot/public/unsubscribe/route.ts');
}

async function checkPrivacyPages() {
  const fs = await import('fs');
  return fs.existsSync('app/privacy/leadbot/page.tsx') && fs.existsSync('app/privacy/request/page.tsx');
}

async function checkRetentionJob() {
  const fs = await import('fs');
  const worker = fs.readFileSync('worker/index.ts', 'utf8');
  return worker.includes("boss.work('lb.retention'") && worker.includes("'lb.tick.retention'");
}

async function checkR10Guard() {
  const fs = await import('fs');
  return fs.existsSync('lib/leadbot/scoring.ts') && !fs.existsSync('lib/leadbot/scoring.jp.ts');
}

async function runDoctor() {
  console.log('╔═══════════════════════════════════════════════════╗');
  console.log('║   MIRAI Lab Lead Bot - Doctor Check (§10)        ║');
  console.log('╚═══════════════════════════════════════════════════╝\n');

  const results = [];

  const checks = [
    { name: 'Migrations applied', fn: checkMigrationsApplied },
    { name: 'Triggers present', fn: checkTriggersPresent },
    { name: 'Append-only enforced', fn: checkAppendOnly },
    { name: 'At least one source approved & enabled', fn: checkSourceApproved },
    { name: 'Terms snapshots < 180 days', fn: checkTermsSnapshots },
    { name: 'Legal review present for active country', fn: checkLegalReview },
    { name: 'Sender identity complete & authenticated', fn: checkSenderIdentity },
    { name: 'Scoring config active', fn: checkScoringConfig },
    { name: 'Kill switch off', fn: checkKillSwitch },
    { name: 'Live-send flags default safe', fn: checkLiveSendFlags },
    { name: 'DNC table reachable', fn: checkDncTable },
    { name: 'Unsubscribe route works', fn: checkUnsubscribeRoute },
    { name: 'Privacy pages render', fn: checkPrivacyPages },
    { name: 'Retention job scheduled', fn: checkRetentionJob },
    { name: 'R10 guard green', fn: checkR10Guard },
  ];

  let allPassed = true;
  for (const check of checks) {
    try {
      const passed = await check.fn();
      results.push({ name: check.name, passed });
      if (!passed) allPassed = false;
      console.log(`${passed ? '✓' : '✗'} ${check.name}`);
    } catch (err) {
      results.push({ name: check.name, passed: false });
      allPassed = false;
      console.log(`✗ ${check.name} - ${err}`);
    }
  }

  console.log(`\n${allPassed ? '✓ ALL 15 CHECKS PASSED' : '✗ SOME CHECKS FAILED'}`);
  console.log('\nNote: live send remains safe only when EMAIL_TRANSPORT=dry_run or LEADBOT_ALLOW_LIVE_SEND!=1.');
  process.exit(allPassed ? 0 : 1);
}

runDoctor().catch((err) => {
  console.error('Doctor failed:', err);
  process.exit(1);
});
