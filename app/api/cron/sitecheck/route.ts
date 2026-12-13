export const runtime = 'nodejs';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  return NextResponse.json({ ok: true, message: 'Site check cron triggered' });
}
