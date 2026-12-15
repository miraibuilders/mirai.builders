import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { twoFactor } from 'better-auth/plugins';
import { db, schema } from '@/db';

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET!,
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        defaultValue: 'viewer',
        input: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  plugins: [
    twoFactor({
      issuer: 'MIRAI Lab',
      totpOptions: {
        digits: 6,
        period: 30,
        backupCodes: { amount: 10, length: 10, storeBackupCodes: 'encrypted' },
      },
      accountLockout: {
        enabled: true,
        maxFailedAttempts: 5,
        durationSeconds: 900,
      },
    }),
  ],
  advanced: {
    crossSubDomainCookies: { enabled: false },
  },
  logging: {
    level: process.env.NODE_ENV === 'development' ? 'debug' : 'warn',
  },
});

export type AuthSession = Awaited<ReturnType<typeof auth.api.getSession>>;
