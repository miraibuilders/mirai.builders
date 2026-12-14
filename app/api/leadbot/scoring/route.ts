export const runtime = 'nodejs';
import { createHash } from 'crypto';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbScoringConfigs } from '@/db/schema/leadbot';
import { and, eq, sql } from 'drizzle-orm';
import { requireAdmin } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';

export async function POST(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const country = body.countryCode || body.config?.country || 'JP';
    const config = body.config || body;
    const existing = await db
      .select({ version: lbScoringConfigs.version })
      .from(lbScoringConfigs)
      .where(eq(lbScoringConfigs.countryCode, country))
      .orderBy(sql`${lbScoringConfigs.version} DESC`)
      .limit(1);
    const version = (existing[0]?.version || 0) + 1;
    const actor = guard.user.email || guard.user.id;

    await db
      .update(lbScoringConfigs)
      .set({ status: 'archived', activatedAt: null, activatedBy: null })
      .where(and(eq(lbScoringConfigs.countryCode, country), eq(lbScoringConfigs.status, 'active')));

    const [row] = await db
      .insert(lbScoringConfigs)
      .values({
        countryCode: country,
        name: `Scoring v${version}`,
        version,
        status: 'active',
        config: {
          ...config,
          contentHash: createHash('sha256').update(JSON.stringify(config)).digest('hex'),
        },
        changeNote: body.changeNote || '',
        createdBy: actor,
        activatedBy: actor,
        activatedAt: new Date(),
      })
      .returning();

    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'scoring.activate',
      entityType: 'scoring_config',
      entityId: row.id,
      countryCode: country,
      after: { version, config },
    });

    return NextResponse.json(row, { status: 201 });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ ok: false, error: err?.message || 'Failed to activate scoring config' }, { status: 500 });
  }
}
