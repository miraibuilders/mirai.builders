#!/usr/bin/env node
/**
 * MIRAI Lab Lead Bot — Apply Database Schema
 *
 * Executes db/migrations/001_initial.sql directly against Neon via `pg`.
 * Idempotent (all statements use IF NOT EXISTS).
 * Safe to run multiple times.
 */

import { readFileSync } from 'fs';
import { Pool } from 'pg';

const sql = readFileSync('db/migrations/001_initial.sql', 'utf8');

async function main() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  try {
    console.log('📋 Applying database schema...');
    await pool.query(sql);
    console.log('✓ Schema applied successfully');
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('❌ Schema application failed:', err);
  process.exit(1);
});
