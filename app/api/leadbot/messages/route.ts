export const runtime = 'nodejs';
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { lbMessages, lbGateDecisions, lbEnrollments, lbConsentRecords, lbSenderIdentities, lbProspectContacts } from '@/db/schema/leadbot';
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

    if (action === 'edit') {
      const [updated] = await db.update(lbMessages)
        .set({ ...updates, status: 'pending_review', edited: true })
        .where(eq(lbMessages.id, id))
        .returning();
      return NextResponse.json(updated);
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to update message' }, { status: 500 });
  }
}
