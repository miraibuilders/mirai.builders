export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbProspects } from '@/db/schema/leadbot';
import { eq, ilike, or, sql, and } from 'drizzle-orm';
import { requireStaff, requireRole } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';

const PATCHABLE = new Set([
  'status',
  'segment',
  'regionCode',
  'industryLabel',
  'phoneE164',
  'primaryDomain',
  'websiteStatus',
  'tags',
]);

export async function GET(req: Request) {
  const guard = await requireRole(req, ['admin', 'editor', 'viewer']);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const tier = searchParams.get('tier');
    const segment = searchParams.get('segment');
    const region = searchParams.get('region');
    const q = searchParams.get('q');
    const country = searchParams.get('country') || 'JP';
    const cursor = searchParams.get('cursor');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);

    const conditions: any[] = [eq(lbProspects.countryCode, country)];
    if (status) conditions.push(eq(lbProspects.status, status as any));
    if (tier) conditions.push(eq(lbProspects.scoreTier, tier as any));
    if (segment) conditions.push(eq(lbProspects.segment, segment));
    if (region) conditions.push(eq(lbProspects.regionCode, region));
    if (q) {
      conditions.push(
        or(
          ilike(lbProspects.name, `%${q}%`),
          ilike(lbProspects.nameCore, `%${q}%`),
          ilike(lbProspects.corpId, `%${q}%`)
        )
      );
    }

    if (cursor) {
      try {
        const cursorObj = JSON.parse(Buffer.from(cursor, 'base64').toString());
        if (cursorObj?.lastSeenAt) {
          conditions.push(sql`${lbProspects.lastSeenAt} < ${new Date(cursorObj.lastSeenAt)}`);
        }
      } catch {
        return NextResponse.json({ error: 'Invalid cursor' }, { status: 400 });
      }
    }

    const rows: any[] = await db
      .select()
      .from(lbProspects)
      .where(and(...conditions))
      .orderBy(sql`${lbProspects.lastSeenAt} DESC`)
      .limit(limit + 1);

    const hasMore = rows.length > limit;
    const data = hasMore ? rows.slice(0, limit) : rows;

    let nextCursor: string | null = null;
    if (hasMore && data.length > 0) {
      const last = data[data.length - 1];
      nextCursor = Buffer.from(JSON.stringify({ lastSeenAt: last.lastSeenAt })).toString('base64');
    }

    return NextResponse.json({ data, nextCursor, count: data.length });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch prospects' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const [created] = await db
      .insert(lbProspects)
      .values({
        id: body.id || undefined,
        countryCode: body.countryCode || 'JP',
        status: body.status || 'discovered',
        name: body.name,
        nameCore: body.nameCore || body.name,
        segment: body.segment,
        regionCode: body.regionCode,
        websiteStatus: body.websiteStatus || 'unknown',
        dedupKey: body.dedupKey || crypto.randomUUID(),
      })
      .returning();

    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'prospect.create',
      entityType: 'prospect',
      entityId: created.id,
      countryCode: created.countryCode,
      after: created,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create prospect' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const body = await req.json();
    const patch: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(body)) {
      if (PATCHABLE.has(key)) patch[key] = value;
    }
    if (Object.keys(patch).length === 0) {
      return NextResponse.json({ error: 'No patchable fields provided' }, { status: 400 });
    }

    const [updated] = await db
      .update(lbProspects)
      .set({ ...patch, lastSeenAt: new Date() } as any)
      .where(eq(lbProspects.id, id))
      .returning();

    if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'prospect.update',
      entityType: 'prospect',
      entityId: id,
      countryCode: updated.countryCode,
      after: patch,
    });

    return NextResponse.json(updated);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update prospect' }, { status: 500 });
  }
}
