'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Image as ImageIcon,
  Plus,
  Send,
  Settings2,
  Trash2,
  Users,
} from 'lucide-react';
import type { CmsPost } from '@/lib/admin/types';
import { canAccessCms, isAdminRole } from '@/lib/admin/navigation';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import {
  Badge,
  Banner,
  Button,
  ButtonLink,
  DataTable,
  Modal,
  PageHeader,
  Select,
  StatCard,
  type DataTableColumn,
} from '@/components/admin/ui';

export default function CmsPage() {
  const { user, state, publishPost, deletePost } = useAdminStore();
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [confirmDelete, setConfirmDelete] = useState<CmsPost | null>(null);

  const allowed = user ? canAccessCms(user.role) : false;
  const admin = user ? isAdminRole(user.role) : false;
  const canEdit = user?.role === 'admin' || user?.role === 'editor';

  const filteredPosts = useMemo(() => {
    if (statusFilter === 'all') return state.posts;
    return state.posts.filter((p) => p.status === statusFilter);
  }, [state.posts, statusFilter]);

  const publishedCount = state.posts.filter((p) => p.status === 'published').length;
  const draftCount = state.posts.filter((p) => p.status === 'draft').length;

  const columns: DataTableColumn<CmsPost>[] = [
    {
      key: 'title',
      header: 'Title',
      sortValue: (p) => p.title,
      render: (p) => (
        <div className="min-w-[220px]">
          <Link
            href={`/cms/posts/${p.id}/edit`}
            className="font-semibold text-[#0A1530] hover:text-[#1F55D6] transition-colors"
          >
            {p.title}
          </Link>
          <p className="text-xs font-mono text-[#5B6B86] mt-0.5">/journal/{p.slug}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (p) => p.status,
      render: (p) => (
        <Badge tone={p.status === 'published' ? 'success' : 'warning'}>{p.status}</Badge>
      ),
    },
    {
      key: 'author',
      header: 'Author',
      sortValue: (p) => p.authorName,
      render: (p) => <span className="text-sm text-[#2B3D5E]">{p.authorName}</span>,
    },
    {
      key: 'updated',
      header: 'Updated',
      sortValue: (p) => p.updatedAt,
      render: (p) => (
        <span className="text-xs font-mono text-[#5B6B86] tabular-nums">{p.updatedAt}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (p) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          {canEdit ? (
            <ButtonLink href={`/cms/posts/${p.id}/edit`} size="sm" variant="secondary">
              Edit
            </ButtonLink>
          ) : (
            <ButtonLink href={`/cms/posts/${p.id}/edit`} size="sm" variant="ghost">
              View
            </ButtonLink>
          )}
          {admin && p.status === 'draft' && (
            <Button size="sm" variant="primary" onClick={() => publishPost(p.id)}>
              <Send className="w-3 h-3" aria-hidden="true" />
              <span>Publish</span>
            </Button>
          )}
          {admin && (
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Delete ${p.title}`}
              onClick={() => setConfirmDelete(p)}
              className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Delete</span>
            </Button>
          )}
        </div>
      ),
    },
  ];

  if (!allowed) {
    return (
      <div className="space-y-4">
        <PageHeader title="CMS" description="Journal posts, authors, media library, and site configuration." />
        <Banner tone="danger" title="Forbidden">
          Your current role does not have access to the CMS workspace. Switch to Admin, Editor, or Viewer from the account menu to preview this section.
        </Banner>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="CMS"
        description="Manage bilingual journal articles, authors, uploaded media assets, and public site settings."
        actions={
          canEdit ? (
            <ButtonLink href="/cms/posts/new" variant="primary">
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New post</span>
            </ButtonLink>
          ) : undefined
        }
      />

      <nav
        aria-label="CMS sections"
        className="cms-nav flex flex-wrap items-center gap-2"
      >
        {canEdit && (
          <ButtonLink href="/cms/posts/new" size="sm" variant="secondary">
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New post</span>
          </ButtonLink>
        )}
        <ButtonLink href="/cms/authors" size="sm" variant="secondary">
          <Users className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Authors ({state.authors.length})</span>
        </ButtonLink>
        <ButtonLink href="/cms/media" size="sm" variant="secondary">
          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Media ({state.media.length})</span>
        </ButtonLink>
        {admin && (
          <ButtonLink href="/cms/site" size="sm" variant="secondary">
            <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Site settings</span>
          </ButtonLink>
        )}
      </nav>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard label="Total posts" value={state.posts.length} accent="brand" />
        <StatCard label="Published" value={publishedCount} accent="success" />
        <StatCard label="Drafts" value={draftCount} accent="warning" />
        <StatCard
          label="Media files"
          value={state.media.length}
          hint={`${state.authors.length} active authors`}
          href="/cms/media"
        />
      </div>

      <DataTable
        caption="CMS posts"
        rows={filteredPosts}
        columns={columns}
        searchLabel="Search posts"
        searchPlaceholder="Search title, slug, or author..."
        searchMatch={(p, q) =>
          p.title.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          p.authorName.toLowerCase().includes(q)
        }
        tableClassName="cms-table"
        rowAttrName="data-post-id"
        defaultSortKey="updated"
        defaultSortDir="desc"
        toolbarExtra={
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
            className="w-36"
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </Select>
        }
        emptyTitle="No matching articles"
        emptyDescription="Create a new draft or broaden your search filter."
        emptyAction={
          canEdit ? (
            <ButtonLink href="/cms/posts/new" variant="primary" size="sm">
              New post
            </ButtonLink>
          ) : undefined
        }
      />

      <Modal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title="Delete post"
        description="This permanently removes the article from the local workspace."
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (confirmDelete) {
                  deletePost(confirmDelete.id);
                  setConfirmDelete(null);
                }
              }}
            >
              Delete post
            </Button>
          </>
        }
      >
        <p className="text-sm text-[#2B3D5E]">
          Are you sure you want to delete{' '}
          <span className="font-semibold text-[#0A1530]">{confirmDelete?.title}</span>?
        </p>
      </Modal>
    </div>
  );
}
