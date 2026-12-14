import React from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin/AdminShell';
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
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect('/login?next=/admin');

  const role = (session.user as any)?.role;
  if (role !== 'admin' && role !== 'editor' && role !== 'viewer') {
    redirect('/');
  }

  return <AdminShell>{children}</AdminShell>;
}
