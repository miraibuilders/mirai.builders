import { NextResponse } from 'next/server';
import { processQueuedHealthChecks } from '@/lib/health-check/service';
import { requireCronAuth } from '@/lib/cron-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const denied = requireCronAuth(req);
  if (denied) return denied;
  const result = await processQueuedHealthChecks(5);
  return NextResponse.json({ ok: true, ...result });
}
