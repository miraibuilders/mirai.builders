import { provisionAdminUser } from '../lib/admin/invites';

const email = (process.env.ADMIN_EMAIL || 'admin@mirai.builders').trim().toLowerCase();
const name = process.env.ADMIN_NAME || 'Mirai Admin';
const configuredPassword = process.env.ADMIN_PASSWORD;

if (!configuredPassword && process.env.NODE_ENV === 'production') {
  throw new Error('ADMIN_PASSWORD is required to seed the admin user in production');
}

const password = configuredPassword || 'mirai-demo-2026';

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required to seed the admin user');
  }

  if (!configuredPassword) {
    console.warn('[seed-auth] ADMIN_PASSWORD not set; using the local demo password');
  }

  const result = await provisionAdminUser({
    email,
    name,
    role: 'admin',
    password,
  });

  console.log(`${result.created ? 'Admin user created' : 'Admin user updated'}: ${email}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[seed-auth] failed:', err);
    process.exit(1);
  });
