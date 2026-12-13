'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { canAccessCms } from '@/lib/admin/navigation';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import PostForm from '@/components/admin/PostForm';
import { Banner, ButtonLink, EmptyState, PageHeader } from '@/components/admin/ui';

export default function EditCmsPostPage() {
  const params = useParams<{ id: string }>();
  const { user, state } = useAdminStore();
  const post = state.posts.find((p) => p.id === params.id);
  const allowed = user ? canAccessCms(user.role) : false;

  if (!allowed) {
    return (
      <div className="space-y-4">
        <PageHeader title="Edit post" />
        <Banner tone="danger" title="Forbidden">
          You do not have permission to view this article.
        </Banner>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="space-y-4">
        <PageHeader title="Post not found" />
        <EmptyState
          title="Article does not exist"
          description="It may have been deleted or the URL is outdated."
          action={
            <ButtonLink href="/cms" variant="primary" size="sm">
              Return to CMS
            </ButtonLink>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={user?.role === 'viewer' ? post.title : 'Edit post'}
        description={`Slug: /journal/${post.slug}`}
        actions={
          <ButtonLink href="/cms" variant="secondary">
            Back to CMS
          </ButtonLink>
        }
      />
      <PostForm mode="edit" initialPost={post} />
    </div>
  );
}
