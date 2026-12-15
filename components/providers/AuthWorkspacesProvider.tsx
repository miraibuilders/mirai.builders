'use client';

import React from 'react';
import { AdminStoreProvider } from '@/components/admin/AdminStoreProvider';
import { LeadBotStoreProvider } from '@/components/leadbot/LeadBotStoreProvider';

export function AuthWorkspacesProvider({ children }: { children: React.ReactNode }) {
  return (
    <AdminStoreProvider>
      <LeadBotStoreProvider>{children}</LeadBotStoreProvider>
    </AdminStoreProvider>
  );
}
