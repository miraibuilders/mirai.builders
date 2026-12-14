export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbDncEntries } from '@/db/schema/leadbot';
import { requireAdmin } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';

export async function POST(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const { countryCode, kind, rawValue, reason, source } = body;
    const value = String(rawValue || '').trim().toLowerCase();
    if (!value) return NextResponse.json({ error: 'rawValue is required' }, { status: 400 });

    const matchType =
      kind === 'domain' ? 'domain'
        : kind === 'phone' ? 'phone'
          : kind === 'corporate_number' ? 'corporate_number'
            : 'email';

    const allowedReasons = new Set([
      'unsubscribed', 'complaint', 'hard_bounce', 'requested_deletion', 'no_solicitation_notice',
      'operator_added', 'legal_hold', 'existing_customer', 'competitor', 'replied_not_interested',
    ]);
    const normalizedReason = allowedReasons.has(reason) ? reason : 'operator_added';

    const [entry] = await db
      .insert(lbDncEntries)
      .values({
        scopeCountry: countryCode || null,
        matchType,
        valueNorm: value,
        valueIsHash: false,
        reason: normalizedReason,
        source: source || 'manual',
        note: reason && reason !== normalizedReason ? `${reason} · Added by ${guard.user.email}` : `Added by ${guard.user.email}`,
        addedBy: guard.user.email || guard.user.id,
      } as any)
      .onConflictDoNothing()
      .returning();

    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'dnc.add',
      entityType: 'dnc_entry',
      entityId: entry?.id || value,
      countryCode,
      after: { kind, value, reason: normalizedReason, note: reason || '' },
    });

    return NextResponse.json({ ok: true, entry: entry || null }, { status: 201 });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ ok: false, error: err?.message || 'Failed to add DNC entry' }, { status: 500 });
  }
}
