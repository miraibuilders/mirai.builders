import fs from 'node:fs';
import path from 'node:path';
import { auth } from '../lib/auth';
import { generateTemporaryPassword, provisionAdminUser } from '../lib/admin/invites';

type SeedUser = {
  email: string;
  name: string;
  role: 'admin' | 'editor' | 'viewer';
};

const users: SeedUser[] = [
  { email: process.env.AGON_EMAIL || 'agon@mirai.builders', name: process.env.AGON_NAME || 'Agon', role: 'admin' },
  { email: process.env.ROGER_EMAIL || 'roger@mirai.builders', name: process.env.ROGER_NAME || 'Roger', role: 'admin' },
];

function passwordFor(email: string): { value: string; source: string } {
  const envKey = `PASSWORD_${email.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`;
  const fromEnv = process.env[envKey];
  if (fromEnv) return { value: fromEnv, source: `env:${envKey}` };
  return { value: generateTemporaryPassword(), source: 'generated' };
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  if (!process.env.BETTER_AUTH_SECRET) throw new Error('BETTER_AUTH_SECRET is required');

  const context = await auth.$context;
  const rows: Array<SeedUser & { password: string | null; source: string; created: boolean }> = [];

  for (const user of users) {
    const email = user.email.trim().toLowerCase();
    const existing = await context.internalAdapter.findUserByEmail(email);
    if (existing?.user && process.env.SEED_RESET_EXISTING !== '1') {
      rows.push({ ...user, email, password: null, source: 'unchanged', created: false });
      console.log(`exists ${user.role} ${email}`);
      continue;
    }

    const passwordInfo = passwordFor(email);
    const result = await provisionAdminUser({ ...user, email, password: passwordInfo.value });
    rows.push({ ...user, email, password: passwordInfo.value, source: passwordInfo.source, created: result.created });
    console.log(`${result.created ? 'created' : 'updated'} ${user.role} ${email}`);
  }

  const outPath = process.env.ACCOUNTS_OUTPUT || path.join(process.cwd(), 'accounts.txt');
  const lines = [
    'MIRAI Lab production accounts (CONFIDENTIAL - do not commit)',
    `Generated: ${new Date().toISOString()}`,
    '',
    ...rows.map((r) =>
      r.password
        ? `- ${r.role} | ${r.name} | ${r.email} | ${r.password} | source=${r.source}`
        : `- ${r.role} | ${r.name} | ${r.email} | password unchanged (existing account)`,
    ),
    '',
    'Next steps:',
    '- Sign in at /login from an allowlisted IP.',
    '- Enroll TOTP 2FA immediately at /admin/security (required).',
    '- Change your password from /admin/security, or use /forgot-password to reset by email.',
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
