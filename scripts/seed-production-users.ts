import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { provisionAdminUser } from '../lib/admin/invites';

type SeedUser = {
  email: string;
  name: string;
  role: 'admin' | 'editor' | 'viewer';
};

const users: SeedUser[] = [
  { email: process.env.ADMIN_EMAIL || 'admin@mirai.builders', name: process.env.ADMIN_NAME || 'Mirai Admin', role: 'admin' },
  { email: process.env.OPS_EMAIL || 'ops@mirai.builders', name: process.env.OPS_NAME || 'Mirai Ops', role: 'admin' },
  { email: process.env.REVIEW_EMAIL || 'review@mirai.builders', name: process.env.REVIEW_NAME || 'Mirai Review', role: 'viewer' },
];

function passwordFor(email: string): string {
  const envKey = `PASSWORD_${email.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`;
  const fromEnv = process.env[envKey];
  if (fromEnv) return fromEnv;
  return crypto.randomBytes(18).toString('base64url');
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  if (!process.env.BETTER_AUTH_SECRET) throw new Error('BETTER_AUTH_SECRET is required');

  const rows: Array<SeedUser & { password: string; created: boolean }> = [];
  for (const user of users) {
    const password = passwordFor(user.email);
    const result = await provisionAdminUser({ ...user, password });
    rows.push({ ...user, password, created: result.created });
    console.log(`${result.created ? 'created' : 'updated'} ${user.role} ${user.email}`);
  }

  const outPath = process.env.ACCOUNTS_OUTPUT || path.join(process.cwd(), 'accounts.txt');
  const lines = [
    'MIRAI Lab production accounts (CONFIDENTIAL - do not commit)',
    `Generated: ${new Date().toISOString()}`,
    '',
    ...rows.map((r) => `- ${r.role} | ${r.name} | ${r.email} | ${r.password}`),
    '',
    'Next steps:',
    '- Sign in at /login from an allowlisted IP.',
    '- Enroll TOTP 2FA immediately at /admin/security (required).',
    '- Store credentials in the password manager, then rotate if shared insecurely.',
    '- Keep ADMIN_ALLOWED_IPS minimal; use invite links for new trusted devices.',
    '',
  ];
  fs.writeFileSync(outPath, lines.join('\n'), { mode: 0o600 });
  console.log(`Wrote credentials to ${outPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
