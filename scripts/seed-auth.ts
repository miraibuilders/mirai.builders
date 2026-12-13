import { eq } from 'drizzle-orm';
import { auth } from '../lib/auth';
import { db } from '../db';
import { user } from '../db/schema/auth';

const email = (process.env.ADMIN_EMAIL || 'admin@mirai.builders').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || 'mirai-demo-2026';
const name = process.env.ADMIN_NAME || 'Mirai Admin';

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required to seed the admin user');
  }

  const existing = await db.select().from(user).where(eq(user.email, email)).limit(1);
  if (existing[0]) {
    await db.update(user).set({ role: 'admin' }).where(eq(user.email, email));
    console.log(`Admin role ensured for ${email}`);
    return;
  }

  await auth.api.signUpEmail({ body: { email, password, name } });
  await db.update(user).set({ role: 'admin', emailVerified: true }).where(eq(user.email, email));
  console.log(`Admin user created: ${email}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[seed-auth] failed:', err);
    process.exit(1);
  });
