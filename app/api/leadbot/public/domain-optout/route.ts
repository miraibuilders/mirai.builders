export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbDncEntries, lbProspectContacts } from '@/db/schema/leadbot';
import { like } from 'drizzle-orm';
import { writeAudit } from '@/lib/leadbot/audit';

function normalizeDomain(input: string): string | null {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return null;
  let host = trimmed;
  try {
    host = new URL(trimmed.includes('://') ? trimmed : `http://${trimmed}`).hostname;
  } catch {
    host = trimmed.replace(/^https?:\/\//, '').split('/')[0];
  }
  host = host.replace(/^www\./, '');
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host)) return null;
  return host;
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const raw: string = body?.domain || body?.website || '';
    const domain = normalizeDomain(raw);
    if (!domain) return NextResponse.json({ error: 'Valid domain required' }, { status: 400 });

    await db
      .insert(lbDncEntries)
      .values({
        matchType: 'domain',
        valueNorm: domain,
        reason: 'requested_deletion',
        source: 'website_notice',
        note: 'Domain-level opt-out via /bot',
        addedBy: 'public',
      })
      .onConflictDoNothing();

    await db
      .update(lbProspectContacts)
      .set({ status: 'suppressed' })
      .where(like(lbProspectContacts.valueNorm, `%@${domain}`));

    await writeAudit({
      actorType: 'system',
      action: 'public.domain_optout',
      entityType: 'dnc_entry',
      entityId: domain,
      after: { domain },
    });

    return NextResponse.json({ ok: true, domain });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to process domain opt-out' }, { status: 500 });
  }
}
