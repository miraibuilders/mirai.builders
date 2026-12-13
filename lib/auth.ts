import { betterAuth } from 'better-auth';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET!,
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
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
  advanced: {
    crossSubDomainCookies: { enabled: false },
  },
  logging: {
    level: process.env.NODE_ENV === 'development' ? 'debug' : 'warn',
  },
});

export type AuthSession = any;