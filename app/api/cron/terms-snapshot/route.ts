import { NextResponse } from 'next/server';
import { requireCronAuth } from '@/lib/cron-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Legal/terms snapshots are handled by source audit workflows; this endpoint exists as an authenticated heartbeat.
export async function GET(req: Request) {
  const denied = requireCronAuth(req);
  if (denied) return denied;
  return NextResponse.json({ ok: true, message: 'terms-snapshot heartbeat', ts: new Date().toISOString() });
}
