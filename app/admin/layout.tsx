import React from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
import { AuthWorkspacesProvider } from '@/components/providers/AuthWorkspacesProvider';
import { auth } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'Internal Console',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function AdminGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  if (!session) redirect('/login?next=/admin');

  const role = (session.user as any)?.role;
  if (role !== 'admin' && role !== 'editor' && role !== 'viewer') {
    redirect('/');
  }

  const twoFactorEnabled = Boolean((session.user as any)?.twoFactorEnabled);
  const pathname = requestHeaders.get('x-mirai-pathname') || '';
  const onSecurityPage = pathname === '/admin/security' || pathname.startsWith('/admin/security/');

  if (!twoFactorEnabled && !onSecurityPage) {
    redirect('/admin/security?required=1');
  }

  return (
    <AuthWorkspacesProvider>
      <AdminShell>{children}</AdminShell>
    </AuthWorkspacesProvider>
  );
}
