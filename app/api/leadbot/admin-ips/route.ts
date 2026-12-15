export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbAdminIpAllowlist } from '@/db/schema/leadbot';
import { and, eq, desc, ilike, or } from 'drizzle-orm';
import { requireAdmin } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';
import { normalizeIp } from '@/lib/admin/ip';

export async function GET(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get('q');
    const active = searchParams.get('active');

    const conditions = [];
    if (q) conditions.push(or(ilike(lbAdminIpAllowlist.ipAddress, `%${q}%`), ilike(lbAdminIpAllowlist.label, `%${q}%`)));
    if (active !== null) conditions.push(eq(lbAdminIpAllowlist.active, active === 'true'));

    const ips = await db.select().from(lbAdminIpAllowlist)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(lbAdminIpAllowlist.addedAt))
      .limit(100);

    return NextResponse.json({ ips });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch IP allowlist' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const { ipAddress, label, expiresAt } = body;
    const normalizedIp = normalizeIp(ipAddress);

    if (!normalizedIp) return NextResponse.json({ error: 'A valid IPv4 or IPv6 address is required' }, { status: 400 });

    const [entry] = await db.insert(lbAdminIpAllowlist).values({
      ipAddress: normalizedIp,
      label,
      addedBy: guard.user.email,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
    }).onConflictDoUpdate({
      target: lbAdminIpAllowlist.ipAddress,
      set: {
        active: true,
        label: label ?? null,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        addedBy: guard.user.email,
        addedAt: new Date(),
      },
    }).returning();

    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'admin_ip.create',
      entityType: 'admin_ip',
      entityId: entry.id,
      after: { ipAddress: normalizedIp, label },
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to add IP allowlist entry' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const body = await req.json();
    const { active, label, expiresAt } = body;

    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const [updated] = await db.update(lbAdminIpAllowlist)
      .set({
        ...(active !== undefined && { active }),
        ...(label !== undefined && { label }),
        ...(expiresAt !== undefined && { expiresAt: new Date(expiresAt) }),
      })
      .where(eq(lbAdminIpAllowlist.id, id))
      .returning();

    if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    return NextResponse.json(updated);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update IP allowlist entry' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    await db.delete(lbAdminIpAllowlist).where(eq(lbAdminIpAllowlist.id, id));
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to delete IP allowlist entry' }, { status: 500 });
  }
}
