'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { UserPlus } from 'lucide-react';
import type { CmsAuthor } from '@/lib/admin/types';
import { canAccessCms } from '@/lib/admin/navigation';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import {
  Avatar,
  Banner,
  Button,
  ButtonLink,
  FormField,
  Input,
  PageHeader,
  Textarea,
} from '@/components/admin/ui';

export default function CmsAuthorsPage() {
  const { user, state, addAuthor } = useAdminStore();
  const [name, setName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [photoUrl, setPhotoUrl] = useState('/images/team/kenji.jpg');
  const [bio, setBio] = useState('');
  const [error, setError] = useState('');

  const allowed = user ? canAccessCms(user.role) : false;
  const canEdit = user?.role === 'admin' || user?.role === 'editor';

  if (!allowed) {
    return (
      <div className="space-y-4">
        <PageHeader title="Authors" />
        <Banner tone="danger" title="Forbidden">
          You do not have permission to view CMS authors.
        </Banner>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !userEmail.trim()) {
      setError('Name and email address are required.');
      return;
    }
    setError('');
    addAuthor({
      name: name.trim(),
      userEmail: userEmail.trim(),
      userId: `usr-${Date.now().toString(36)}`,
      photoUrl: photoUrl.trim(),
      bio: bio.trim(),
    });
    setName('');
    setUserEmail('');
    setBio('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Authors"
        description="Manage bylines, portrait URLs, and short bios linked to journal posts."
        actions={
          <ButtonLink href="/cms" variant="secondary">
            Back to CMS
          </ButtonLink>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className={canEdit ? 'xl:col-span-8' : 'xl:col-span-12'}>
          <div className="ui-table-viewport border border-[#D4E0F5] bg-white shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
            <table className="cms-table ui-table w-full border-collapse text-left text-sm">
              <caption className="ui-sr-only">CMS authors</caption>
              <thead>
                <tr className="border-b border-[#D4E0F5] bg-[#F5F8FD] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4C5E7D]">
                  <th className="px-4 py-3">Author</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Bio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9F0FA]">
                {state.authors.map((author: CmsAuthor) => {
                  const hasLocalPhoto = author.photoUrl.startsWith('/images/');
                  return (
                    <tr key={author.id} className="hover:bg-[#F7FAFF] transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          {hasLocalPhoto ? (
                            <Image
                              src={author.photoUrl}
                              alt={author.name}
                              width={36}
                              height={36}
                              referrerPolicy="no-referrer"
                              className="w-9 h-9 rounded-full object-cover border border-[#C9D8F5]"
                            />
                          ) : (
                            <Avatar name={author.name} size="md" />
                          )}
                          <span className="font-semibold text-[#0A1530]">{author.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-[#4C5E7D] whitespace-nowrap">
                        {author.userEmail}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5B6B86] leading-relaxed">
                        {author.bio || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {canEdit && (
          <form
            onSubmit={handleSubmit}
            className="xl:col-span-4 rounded-xl border border-[#D4E0F5] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(10,21,48,0.03)]"
          >
            <h2 className="text-sm font-semibold text-[#0A1530]">Add author</h2>
            {error && <Banner tone="danger">{error}</Banner>}
            <FormField label="Full name" htmlFor="author-name" required>
              <Input
                id="author-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aoi Watanabe"
              />
            </FormField>
            <FormField label="Email" htmlFor="author-email" required>
              <Input
                id="author-email"
                type="email"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                placeholder="aoi@mirailab.jp"
              />
            </FormField>
            <FormField label="Portrait path" htmlFor="author-photo" optional>
              <Input
                id="author-photo"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="/images/team/elena.jpg"
                className="font-mono text-xs"
              />
            </FormField>
            <FormField label="Short bio" htmlFor="author-bio" optional>
              <Textarea
                id="author-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Infrastructure engineer focused on security and reliability."
              />
            </FormField>
            <Button type="submit" variant="primary" className="w-full">
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              <span>Add author</span>
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
