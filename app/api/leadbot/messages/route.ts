export const runtime = 'nodejs';
import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbMessages, lbGateDecisions, lbEnrollments, lbConsentRecords, lbSenderIdentities, lbProspectContacts, lbMessageEvents } from '@/db/schema/leadbot';
import { eq, desc, and } from 'drizzle-orm';
import { requireStaff } from '@/lib/leadbot/guard';
import { writeAudit } from '@/lib/leadbot/audit';

export async function GET(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const country = searchParams.get('country') || 'JP';

    const conditions: any[] = [];
    if (status) conditions.push(eq(lbMessages.status, status as any));

    const messages = await db.select().from(lbMessages)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(lbMessages.scheduledFor))
      .limit(100);

    return NextResponse.json({ messages });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const reqBody = await req.json();
    const { prospectId, contactId, enrollmentId, stepId, templateId, subject, body, channel, senderIdentityId } = reqBody;

    if (!prospectId || !contactId || !enrollmentId || !stepId || !senderIdentityId) {
      return NextResponse.json(
        { error: 'prospectId, contactId, enrollmentId, stepId and senderIdentityId are required' },
        { status: 400 }
      );
    }

    const contact = await db
      .select({ valueNorm: lbProspectContacts.valueNorm })
      .from(lbProspectContacts)
      .where(eq(lbProspectContacts.id, contactId))
      .limit(1);

    const [message] = await db.insert(lbMessages).values({
      enrollmentId,
      stepId,
      prospectId,
      contactId,
      channel: channel || 'email',
      toEmailNorm: contact[0]?.valueNorm ?? null,
      status: 'pending_review',
      approvalMode: 'human',
      senderIdentityId,
      templateId: templateId || null,
      subject,
      bodyText: body,
      tokens: {},
      personalizationReasons: [],
    }).returning();

    await db.insert(lbGateDecisions).values({
      stage: 'draft',
      prospectId,
      contactId,
      messageId: message.id,
      allowed: true,
      reasons: [{ name: 'draft_created', passed: true, detail: 'Message drafted for review' }],
    });

    await writeAudit({
      actorType: 'user',
      actorId: guard.user.id,
      action: 'message.create',
      entityType: 'message',
      entityId: message.id,
    });

    return NextResponse.json(message, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to create message' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const { action, ...updates } = await req.json();

    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    if (action === 'approve') {
      const [updated] = await db.update(lbMessages)
        .set({ status: 'approved', approvalMode: 'human', approvedBy: guard.user.email, approvedAt: new Date() })
        .where(eq(lbMessages.id, id))
        .returning();

      await db.insert(lbGateDecisions).values({
        stage: 'approve',
        messageId: id,
        allowed: true,
        reasons: [{ name: 'human_approval', passed: true, detail: `Approved by ${guard.user.email}` }],
      });

      await writeAudit({
        actorType: 'user',
        actorId: guard.user.id,
        action: 'message.approve',
        entityType: 'message',
        entityId: id,
      });

      return NextResponse.json(updated);
    }

    if (action === 'reject') {
      const [updated] = await db.update(lbMessages)
        .set({ status: 'rejected', error: updates.reason || 'Rejected' } as any)
        .where(eq(lbMessages.id, id))
        .returning();
      return NextResponse.json(updated);
    }

    if (action === 'edit' || (!action && (updates.subject !== undefined || updates.body !== undefined))) {
      const patch: any = { status: 'pending_review', edited: true };
      if (updates.subject !== undefined) patch.subject = updates.subject;
      if (updates.body !== undefined) patch.bodyText = updates.body;
      const [updated] = await db.update(lbMessages)
        .set(patch)
        .where(eq(lbMessages.id, id))
        .returning();
      return NextResponse.json(updated);
    }

    if (action === 'mark_posted') {
      const [updated] = await db.update(lbMessages)
        .set({
          status: 'sent',
          sentAt: new Date(),
          approvalMode: 'human',
          approvedBy: guard.user.email || guard.user.id,
          approvedAt: new Date(),
        })
        .where(eq(lbMessages.id, id))
        .returning();

      await db.insert(lbMessageEvents).values({
        messageId: id,
        type: 'sent',
        payload: { channel: 'letter', postedBy: guard.user.email, mode: 'posted' },
        dedupeKey: `posted-${id}-${randomUUID()}`,
      });

      await writeAudit({
        actorType: 'user',
        actorId: guard.user.id,
        action: 'message.mark_posted',
        entityType: 'message',
        entityId: id,
      });
      return NextResponse.json(updated);
    }

    if (action === 'dry_run') {
      const rows = await db.select().from(lbMessages).where(eq(lbMessages.id, id)).limit(1);
      if (!rows[0]) return NextResponse.json({ error: 'Message not found' }, { status: 404 });

      await db.insert(lbMessageEvents).values({
        messageId: id,
        type: 'queued',
        payload: { mode: 'dry_run', to: rows[0].toEmailNorm, subject: rows[0].subject },
        dedupeKey: `dryrun-${id}-${randomUUID()}`,
      });

      await writeAudit({
        actorType: 'user',
        actorId: guard.user.id,
        action: 'message.dry_run',
        entityType: 'message',
        entityId: id,
      });

      return NextResponse.json({ ok: true, dryRun: true, to: rows[0].toEmailNorm, subject: rows[0].subject });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update message' }, { status: 500 });
  }
}
