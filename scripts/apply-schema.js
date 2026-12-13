#!/usr/bin/env node
/**
 * MIRAI Lab Lead Bot — Apply Database Schema
 *
 * Applies every .sql file in db/migrations (sorted by name) directly via `pg`.
 * All statements are idempotent (IF NOT EXISTS / CREATE OR REPLACE).
 * Safe to run multiple times.
 */

import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';
import { Pool } from 'pg';

const MIGRATIONS_DIR = 'db/migrations';

async function main() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    const files = readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const sql = readFileSync(join(MIGRATIONS_DIR, file), 'utf8');
      console.log(`📋 Applying ${file}...`);
      await pool.query(sql);
      console.log(`✓ ${file} applied`);
    }

    console.log('✓ Schema applied successfully');
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('❌ Schema application failed:', err);
  process.exit(1);
});
