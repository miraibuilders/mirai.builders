import { db } from '@/db';
import { lbAuditLog } from '@/db/schema/leadbot';

export interface AuditEntry {
  actorType: 'user' | 'system' | 'worker';
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  countryCode?: string | null;
  before?: unknown;
  after?: unknown;
  requestId?: string | null;
}

export async function writeAudit(entry: AuditEntry): Promise<void> {
  try {
    await db.insert(lbAuditLog).values({
      actorType: entry.actorType,
      actorId: entry.actorId ?? null,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId ?? null,
      countryCode: entry.countryCode ?? null,
      before: entry.before ?? null,
      after: entry.after ?? null,
      requestId: entry.requestId ?? null,
    });
  } catch (err) {
    console.error('[audit] failed to write entry', err);
  }
}
