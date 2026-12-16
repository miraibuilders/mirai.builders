import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { contactRequests } from '@/db/schema/contact-request';
import { requireStaff } from '@/lib/leadbot/guard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;
  try {
    const items = await db.select().from(contactRequests).orderBy(contactRequests.createdAt);
    return NextResponse.json({ items });
  } catch (e) {
    console.error('[admin/contact-requests] list failed', e);
    return NextResponse.json({ items: [], error: 'Failed to load contact requests' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const guard = await requireStaff(req);
  if (!guard.ok) return guard.response;

  try {
    const body = await req.json();
    const id = String(body?.id ?? '');
    const promotedLeadId = String(body?.promotedLeadId ?? '');
    if (!id || !promotedLeadId) {
      return NextResponse.json({ error: 'id and promotedLeadId are required' }, { status: 400 });
    }

    const [item] = await db
      .update(contactRequests)
      .set({ status: 'promoted', promotedLeadId, updatedAt: new Date() })
      .where(eq(contactRequests.id, id))
      .returning();
    if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ item });
  } catch (e) {
    console.error('[admin/contact-requests] update failed', e);
    return NextResponse.json({ error: 'Failed to update contact request' }, { status: 500 });
  }
}
