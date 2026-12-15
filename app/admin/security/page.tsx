import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { PageHeader } from '@/components/admin/ui';
import { SecurityPanel } from '@/components/admin/security/SecurityPanel';

export const metadata: Metadata = {
  title: 'Access & security',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function SecurityPage({
  searchParams,
}: {
  searchParams: Promise<{ required?: string }>;
}) {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session) redirect('/login?next=/admin/security');

  const { required } = await searchParams;
  const currentIp = requestHeaders.get('x-mirai-ip') || '';
  const user = session.user as { email: string; twoFactorEnabled?: boolean };

  return (
    <div className="container max-w-none space-y-6">
      <PageHeader
        title="Access & security"
        description="IP-gated access, single-use invitations with QR codes, and mandatory TOTP two-factor authentication."
      />

      {required === '1' && !user.twoFactorEnabled && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Register an authenticator app to unlock the rest of the admin workspace. Until then, only this security page is available.
        </div>
      )}

      <SecurityPanel
        email={user.email}
        twoFactorEnabledInitial={Boolean(user.twoFactorEnabled)}
        currentIp={currentIp}
      />
    </div>
  );
}
