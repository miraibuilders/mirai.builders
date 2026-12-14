export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbAppSettings, lbCountryProfiles, lbSenderIdentities } from '@/db/schema/leadbot';
import { and, eq } from 'drizzle-orm';
import { requireAdmin, requireStaff } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';

async function upsertSetting(scope: string, key: string, value: any, actor: string) {
  const existing = await db
    .select()
    .from(lbAppSettings)
    .where(and(eq(lbAppSettings.scope, scope), eq(lbAppSettings.key, key)))
    .limit(1);

  if (existing[0]) {
    return db
      .update(lbAppSettings)
      .set({ value, updatedBy: actor, updatedAt: new Date() })
      .where(and(eq(lbAppSettings.scope, scope), eq(lbAppSettings.key, key)))
      .returning();
  }

  return db
    .insert(lbAppSettings)
    .values({ scope, key, value, updatedBy: actor })
    .returning();
}

export async function GET(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const country = searchParams.get('country') || 'JP';

    const [settings, profiles, senders] = await Promise.all([
      db.select().from(lbAppSettings),
      db.select().from(lbCountryProfiles),
      db.select().from(lbSenderIdentities).where(eq(lbSenderIdentities.countryCode, country)),
    ]);

    return NextResponse.json({ settings, profiles, senders });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const guard = await requireAdmin(req);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const country = (body.countryCode || 'JP') as string;
    const actor = guard.user.email || guard.user.id;
    const updated: Record<string, unknown> = {};

    if (typeof body.killSwitchActive === 'boolean') {
      const [row] = await upsertSetting(
        'global',
        'email',
        { kill_switch: body.killSwitchActive, reason: body.killSwitchReason || '' },
        actor
      );
      updated.killSwitch = row;
    }

    if (typeof body.legalReviewApproved === 'boolean') {
      const profiles = await db
        .select()
        .from(lbCountryProfiles)
        .where(eq(lbCountryProfiles.countryCode, country as any))
        .limit(1);

      const current = (profiles[0]?.legalReview as any) || {};
      const legalReview = {
        ...current,
        approved: body.legalReviewApproved,
        date: body.legalReviewApproved ? new Date().toISOString().slice(0, 10) : null,
        note: body.legalReviewNote ?? current.note ?? '',
      };

      const [row] = await db
        .update(lbCountryProfiles)
        .set({ legalReview, updatedAt: new Date() })
        .where(eq(lbCountryProfiles.countryCode, country as any))
        .returning();
      updated.legalReview = row;
    }

    if (body.retention) {
      const [row] = await upsertSetting(country, 'retention', body.retention, actor);
      updated.retention = row;
    }

    if (body.senderIdentity) {
      const s = body.senderIdentity;
      const patch: any = {};
      for (const key of [
        'label', 'fromName', 'fromEmail', 'replyTo', 'legalName', 'postalAddress',
        'contactPhone', 'complaintsContact', 'optoutEmail', 'transport',
        'smtpSecretRef', 'imapSecretRef', 'spfOk', 'dkimOk', 'dmarcOk', 'dailyCap', 'status',
      ]) {
        if (s[key] !== undefined) patch[key] = s[key];
      }
      if (Object.keys(patch).length) {
        const rows = await db
          .select()
          .from(lbSenderIdentities)
          .where(eq(lbSenderIdentities.countryCode, country))
          .limit(1);
        if (rows[0]) {
          const [row] = await db
            .update(lbSenderIdentities)
            .set(patch)
            .where(eq(lbSenderIdentities.id, rows[0].id))
            .returning();
          updated.senderIdentity = row;
        } else {
          const [row] = await db
            .insert(lbSenderIdentities)
            .values({
              countryCode: country,
              label: patch.label || 'Default',
              fromName: patch.fromName || 'MIRAI Lab',
              fromEmail: patch.fromEmail || '',
              ...patch,
            })
            .returning();
          updated.senderIdentity = row;
        }
      }
    }

    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'settings.update',
      entityType: 'settings',
      entityId: country,
      after: updated,
    });

    return NextResponse.json({ success: true, updated });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err?.message || 'Failed to update settings' }, { status: 500 });
  }
}
