export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbDncEntries } from '@/db/schema/leadbot';
import { eq, and, or, ilike, isNull } from 'drizzle-orm';
import { requireStaff, requireAdmin } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';

export async function GET(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const country = searchParams.get('country') || 'JP';
    const q = searchParams.get('q');

    const conditions: any[] = [];
    if (country) conditions.push(or(eq(lbDncEntries.scopeCountry, country), isNull(lbDncEntries.scopeCountry)));
    if (q) conditions.push(ilike(lbDncEntries.valueNorm, `%${q}%`));

    const entries = await db.select().from(lbDncEntries)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(lbDncEntries.addedAt)
      .limit(100);

    return NextResponse.json({ entries });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch DNC entries' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { matchType, valueNorm, reason, source, scopeCountry, note, addedBy } = body;

    const [entry] = await db.insert(lbDncEntries).values({
      matchType,
      valueNorm,
      reason,
      source: source || 'manual',
      scopeCountry: scopeCountry || undefined,
      note,
      addedBy,
    }).returning();

    return NextResponse.json(entry, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create DNC entry' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    await db.delete(lbDncEntries).where(eq(lbDncEntries.id, id));
    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'dnc.delete',
      entityType: 'dnc_entry',
      entityId: id,
    });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to delete DNC entry' }, { status: 500 });
  }
}
