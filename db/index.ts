import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as leadbotSchema from './schema/leadbot';
import * as authSchema from './schema/auth';
import * as healthCheckSchema from './schema/health-check';
import * as contactRequestSchema from './schema/contact-request';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const schema = { ...leadbotSchema, ...authSchema, ...healthCheckSchema, ...contactRequestSchema };

export const db = drizzle(pool, { schema });
export { pool };
export * from './schema/leadbot';
export * from './schema/health-check';
export * from './schema/contact-request';
