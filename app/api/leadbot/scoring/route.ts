export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbScoringConfigs } from '@/db/schema/leadbot';
import { eq, sql } from 'drizzle-orm';
import { requireStaff } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';

export async function GET(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const country = searchParams.get('country') || 'JP';

    const configs = await db.select().from(lbScoringConfigs)
      .where(eq(lbScoringConfigs.countryCode, country));

    return NextResponse.json({ configs });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch scoring configs' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const { name, countryCode, config, changeNote, status } = body;

    const [created] = await db.insert(lbScoringConfigs).values({
      name,
      countryCode: countryCode || 'JP',
      version: 1,
      status: status || 'draft',
      config: config || {},
      changeNote,
      createdBy: guard.user.email,
    }).returning();

    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create scoring config' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const { action } = await req.json();

    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    if (action === 'activate') {
      const config = await db.select().from(lbScoringConfigs).where(eq(lbScoringConfigs.id, id)).limit(1);
      if (!config[0]) return NextResponse.json({ error: 'Config not found' }, { status: 404 });

      await db.update(lbScoringConfigs)
        .set({ status: 'draft' })
        .where(eq(lbScoringConfigs.countryCode, config[0].countryCode as any));

      const [activated] = await db.update(lbScoringConfigs)
        .set({ status: 'active', activatedBy: guard.user.email, activatedAt: new Date() })
        .where(eq(lbScoringConfigs.id, id))
        .returning();

      await writeAudit({
        actorType: 'user',
        actorId: guard.user.id,
        action: 'scoring.activate',
        entityType: 'scoring_config',
        entityId: id,
      });

      return NextResponse.json(activated);
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update scoring config' }, { status: 500 });
  }
}
