import { pgTable, text, timestamp, jsonb } from 'drizzle-orm/pg-core';

export const contactRequests = pgTable('contact_requests', {
  id: text('id').primaryKey(),
  ticketId: text('ticket_id').notNull().unique(),
  name: text('name').notNull(),
  company: text('company').notNull().default(''),
  email: text('email').notNull(),
  phone: text('phone').notNull().default(''),
  topics: jsonb('topics').$type<string[]>().notNull().default([]),
  message: text('message').notNull(),
  preferredLanguage: text('preferred_language').notNull().default('ja'),
  status: text('status').notNull().default('new'),
  promotedLeadId: text('promoted_lead_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
