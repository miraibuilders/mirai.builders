import { NextResponse } from 'next/server';
import { db } from '@/db';
import { healthCheckRequests } from '@/db/schema/health-check';
import { eq } from 'drizzle-orm';
import { requireCronAuth } from '@/lib/cron-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Lightweight cron: report health-check queue depth for observability; actual scans are processed by /api/cron/health-check.
export async function GET(req: Request) {
  const denied = requireCronAuth(req);
  if (denied) return denied;
  const rows = await db.select({ status: healthCheckRequests.status }).from(healthCheckRequests);
  const counts = rows.reduce<Record<string, number>>((acc, r) => { acc[r.status] = (acc[r.status] || 0) + 1; return acc; }, {});
  return NextResponse.json({ ok: true, counts, total: rows.length, ts: new Date().toISOString() });
}
