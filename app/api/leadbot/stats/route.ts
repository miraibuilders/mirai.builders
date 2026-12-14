export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbProspects, lbMessages, lbSources, lbPrivacyRequests, lbDncEntries, lbSourceRuns, lbScoringConfigs, lbSenderIdentities, lbCountryProfiles } from '@/db/schema/leadbot';
import { eq, desc } from 'drizzle-orm';
import { requireStaff } from '@/lib/leadbot/guard';

export async function GET(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const country = searchParams.get('country') || 'JP';

    const [prospects, messages, sources, privacy, dncCount, runs, scoring, sender, profile] = await Promise.all([
      db.select().from(lbProspects).where(eq(lbProspects.countryCode, country)),
      db.select().from(lbMessages),
      db.select().from(lbSources).where(eq(lbSources.countryCode, country)),
      db.select().from(lbPrivacyRequests).where(eq(lbPrivacyRequests.countryCode, country)),
      db.select({ id: lbDncEntries.id }).from(lbDncEntries).where(eq(lbDncEntries.scopeCountry, country)),
      db.select().from(lbSourceRuns).where(eq(lbSourceRuns.countryCode, country)).orderBy(desc(lbSourceRuns.startedAt)).limit(20),
      db.select().from(lbScoringConfigs).where(eq(lbScoringConfigs.countryCode, country)).orderBy(desc(lbScoringConfigs.version)).limit(10),
      db.select().from(lbSenderIdentities).where(eq(lbSenderIdentities.countryCode, country)).limit(1),
      db.select().from(lbCountryProfiles).where(eq(lbCountryProfiles.countryCode, country as any)).limit(1),
    ]);

    return NextResponse.json({
      prospects,
      messages,
      sources,
      privacyRequests: privacy,
      dncCount: dncCount.length,
      runs,
      scoringConfigs: scoring,
      senderIdentity: sender[0] || null,
      countryProfile: profile[0] || null,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch leadbot stats' }, { status: 500 });
  }
}
