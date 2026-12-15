import type { Metadata } from 'next';
import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { adminInvite } from '@/db/schema/auth';
import { hashInviteToken } from '@/lib/admin/invites';
import { maskEmail } from '@/lib/admin/ip';
import { AdminAccessRedeem } from '@/components/admin/AdminAccessRedeem';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Admin access',
  robots: { index: false, follow: false, noarchive: true, nosnippet: true },
};

function formatExpiry(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(date) + ' UTC';
}

export default async function AdminAccessPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const tokenHash = hashInviteToken(token);
  const now = new Date();

  const [invite] = await db
    .select({
      email: adminInvite.email,
      role: adminInvite.role,
      expiresAt: adminInvite.expiresAt,
      consumedAt: adminInvite.consumedAt,
      revokedAt: adminInvite.revokedAt,
    })
    .from(adminInvite)
    .where(eq(adminInvite.tokenHash, tokenHash))
    .limit(1);

  const valid =
    Boolean(invite) &&
    !invite.consumedAt &&
    !invite.revokedAt &&
    invite.expiresAt.getTime() > now.getTime();

  return (
    <main className="min-h-screen bg-[#030916] px-5 py-16 sm:px-8">
      <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col justify-center">
        <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm text-[#9AB0D1] hover:text-white">
          <span aria-hidden="true">←</span>
          MIRAI Lab
        </Link>

        {valid && invite ? (
          <AdminAccessRedeem
            token={token}
            email={maskEmail(invite.email)}
            role={invite.role}
            expiresAt={formatExpiry(invite.expiresAt)}
          />
        ) : (
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 sm:p-8 text-[#F5F8FD]">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7FA6FF]">
              Access link unavailable
            </p>
            <h1 className="mt-3 font-display text-2xl font-semibold">
              This link is invalid, expired, revoked, or already used.
            </h1>
            <p className="mt-3 text-sm text-[#B4C4DE]">
              Ask the workspace owner to create a new single-use access link from the admin dashboard.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center justify-center rounded-lg border border-white/15 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
            >
              Back to MIRAI Lab
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
