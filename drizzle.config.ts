import type { Config } from 'drizzle-kit';

export default {
  schema: './db/schema/leadbot.ts',
  out: './db/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    connectionString: process.env.DATABASE_URL!,
  },
  verbose: true,
  strict: true,
} as Config;
