#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const key = process.env.INDEXNOW_KEY;
if (!key) {
  console.error('INDEXNOW_KEY is required');
  process.exit(1);
}
if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) {
  console.error('INDEXNOW_KEY must be 8-128 chars: letters/numbers/hyphen');
  process.exit(1);
}
const out = path.join(process.cwd(), 'public', `${key}.txt`);
fs.writeFileSync(out, key + '\n');
console.log(`Wrote ${out}`);
