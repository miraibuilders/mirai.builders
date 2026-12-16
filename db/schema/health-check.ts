import { pgTable, uuid, text, timestamp, jsonb, index } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const healthCheckRequests = pgTable('health_check_requests', {
  id: uuid('id').primaryKey().default(sql`gen_random_uuid()`),
  referenceId: text('reference_id').notNull().unique(),
  reportToken: text('report_token').notNull().unique(),
  domain: text('domain').notNull(),
  normalizedUrl: text('normalized_url').notNull(),
  email: text('email').notNull(),
  locale: text('locale').notNull().default('ja'),
  status: text('status').notNull().default('queued'),
  overallGrade: text('overall_grade'),
  summary: jsonb('summary').notNull().default(sql`'{}'::jsonb`),
  checks: jsonb('checks').notNull().default(sql`'[]'::jsonb`),
  lighthouse: jsonb('lighthouse').notNull().default(sql`'{}'::jsonb`),
  reportHtml: text('report_html'),
  error: text('error'),
  requestedIp: text('requested_ip'),
  userAgent: text('user_agent'),
  emailStatus: text('email_status').notNull().default('pending'),
  emailSentAt: timestamp('email_sent_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
}, (table) => ({
  createdAtIdx: index('health_check_requests_created_at_idx').on(table.createdAt),
  statusIdx: index('health_check_requests_status_idx').on(table.status),
  domainIdx: index('health_check_requests_domain_idx').on(table.domain),
}));
