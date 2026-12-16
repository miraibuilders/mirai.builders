import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbHttpLog, lbProspectSourceRecords } from '@/db/schema/leadbot';
import { sql } from 'drizzle-orm';
import { requireCronAuth } from '@/lib/cron-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const denied = requireCronAuth(req);
  if (denied) return denied;
  const cutoff = new Date(Date.now() - 90 * 86_400_000);
  const httpDeleted = await db.delete(lbHttpLog).where(sql`at < ${cutoff}`).returning({ id: lbHttpLog.id });
  await db.update(lbProspectSourceRecords).set({ raw: null } as any).where(sql`fetched_at < ${cutoff}`);
  return NextResponse.json({ ok: true, purgedBefore: cutoff.toISOString(), httpLogPurged: httpDeleted.length });
}
