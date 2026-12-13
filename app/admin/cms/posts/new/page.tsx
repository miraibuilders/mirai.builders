'use client';

import React from 'react';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import PostForm from '@/components/admin/PostForm';
import { Banner, ButtonLink, PageHeader } from '@/components/admin/ui';

export default function NewCmsPostPage() {
  const { user } = useAdminStore();
  const canEdit = user?.role === 'admin' || user?.role === 'editor';

  return (
    <div className="space-y-6">
      <PageHeader
        title="New post"
        description="Draft a bilingual journal article with live SEO preview and optional FAQ JSON-LD."
        actions={
          <ButtonLink href="/cms" variant="secondary">
            Back to CMS
          </ButtonLink>
        }
      />

      {!canEdit ? (
        <Banner tone="warning" title="Read-only role">
          Only Admins and Editors can create new CMS drafts.
        </Banner>
      ) : (
        <PostForm mode="create" />
      )}
    </div>
  );
}
