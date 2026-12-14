export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { db } from '@/db';
import { lbProspects, lbProspectSourceRecords, lbSources } from '@/db/schema/leadbot';
import { eq } from 'drizzle-orm';
import { requireStaff } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';

export async function POST(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const rows: any[] = Array.isArray(body.rows) ? body.rows : [];
    const country = body.countryCode || 'JP';
    const licence = body.licence || 'operator-provided';
    const provenanceNote = body.provenanceNote || '';

    if (!rows.length) return NextResponse.json({ error: 'No rows provided' }, { status: 400 });
    if (rows.length > 500) return NextResponse.json({ error: 'Maximum 500 rows per import' }, { status: 400 });

    let created = 0;
    let skipped = 0;

    await db.insert(lbSources).values({
      id: 'jp_csv_import',
      countryCode: country,
      category: 'import',
      name: 'Manual CSV Import',
      adapterKey: 'manualCsv',
      mode: 'manual_import',
      status: 'needs_review',
      licence: 'Operator Verified CSV',
      evaluation: {},
    }).onConflictDoNothing();

    for (const row of rows) {
      const businessName = String(row.businessName || '').trim();
      if (!businessName) {
        skipped += 1;
        continue;
      }
      const url = String(row.websiteUrl || '').trim();
      const domain = url.replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase();
      const dedupKey = createHash('sha256')
        .update(`${country}|${businessName}|${domain}`)
        .digest('hex');

      const existing = await db
        .select({ id: lbProspects.id })
        .from(lbProspects)
        .where(eq(lbProspects.dedupKey, dedupKey))
        .limit(1);
      if (existing[0]) {
        skipped += 1;
        continue;
      }

      const [prospect] = await db
        .insert(lbProspects)
        .values({
          countryCode: country,
          status: 'discovered',
          corpIdScheme: 'csv_import',
          corpId: createHash('sha256').update(`${businessName}|${domain}`).digest('hex').slice(0, 24),
          name: businessName,
          nameCore: businessName,
          segment: row.segment || null,
          regionCode: row.region || null,
          primaryDomain: domain || null,
          websiteStatus: domain ? 'unknown' : 'no_site',
          dedupKey,
          scoreStale: true,
          tags: ['csv_import'],
        } as any)
        .returning();

      await db.insert(lbProspectSourceRecords).values({
        prospectId: prospect.id,
        sourceId: 'jp_csv_import',
        sourceRecordId: `import-${prospect.id}`,
        sourceUrl: url || null,
        fetchedAt: new Date(),
        licence,
        attribution: 'Operator-uploaded CSV',
        payloadHash: dedupKey,
        normalized: { ...row, provenanceNote },
        raw: row,
        matchMethod: 'operator',
        isCurrent: true,
      } as any).onConflictDoNothing();

      created += 1;
    }

    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'prospects.import',
      entityType: 'prospects',
      countryCode: country,
      after: { created, skipped, licence, provenanceNote },
    });

    return NextResponse.json({ ok: true, count: created, skipped });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ ok: false, error: err?.message || 'Import failed' }, { status: 500 });
  }
}
