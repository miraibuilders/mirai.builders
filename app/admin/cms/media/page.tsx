'use client';

import React, { useRef } from 'react';
import Image from 'next/image';
import { Copy, FileImage, Upload } from 'lucide-react';
import type { CmsMediaItem } from '@/lib/admin/types';
import { formatBytes } from '@/lib/admin/math';
import { canAccessCms } from '@/lib/admin/navigation';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import {
  Badge,
  Banner,
  Button,
  ButtonLink,
  PageHeader,
} from '@/components/admin/ui';

export default function CmsMediaPage() {
  const { user, state, addMedia, pushToast } = useAdminStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allowed = user ? canAccessCms(user.role) : false;
  const canEdit = user?.role === 'admin' || user?.role === 'editor';

  if (!allowed) {
    return (
      <div className="space-y-4">
        <PageHeader title="Media" />
        <Banner tone="danger" title="Forbidden">
          You do not have permission to view the media library.
        </Banner>
      </div>
    );
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    addMedia({
      filename: file.name,
      mimeType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
      url: objectUrl,
    });
    e.target.value = '';
  };

  const handleCopy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      pushToast('info', 'Copied asset URL');
    } catch {
      pushToast('error', 'Clipboard copy unavailable');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Media"
        description="Static portraits and client-side preview uploads available for articles and case studies."
        actions={
          <div className="flex items-center gap-2">
            {canEdit && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  name="file"
                  aria-label="Upload media file"
                  accept="image/*,.pdf"
                  onChange={handleFileChange}
                  className="ui-sr-only"
                />
                <Button
                  variant="primary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>Upload file</span>
                </Button>
              </>
            )}
            <ButtonLink href="/cms" variant="secondary">
              Back to CMS
            </ButtonLink>
          </div>
        }
      />

      <div className="ui-table-viewport border border-[#D4E0F5] bg-white shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
        <table className="cms-table ui-table w-full border-collapse text-left text-sm">
          <caption className="ui-sr-only">CMS media library</caption>
          <thead>
            <tr className="border-b border-[#D4E0F5] bg-[#F5F8FD] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4C5E7D]">
              <th className="px-4 py-3">Asset</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Size</th>
              <th className="px-4 py-3">Uploaded</th>
              <th className="px-4 py-3 text-right">URL</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E9F0FA]">
            {state.media.map((item: CmsMediaItem) => {
              const isLocalImage = item.url.startsWith('/images/') && item.mimeType.startsWith('image/');
              return (
                <tr key={item.id} className="hover:bg-[#F7FAFF] transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {isLocalImage ? (
                        <Image
                          src={item.url}
                          alt={item.filename}
                          width={44}
                          height={44}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-lg object-cover border border-[#C9D8F5] shrink-0"
                        />
                      ) : (
                        <span className="w-11 h-11 rounded-lg bg-[#EAF1FC] text-[#2A6BFF] border border-[#C9D8F5] inline-flex items-center justify-center shrink-0">
                          <FileImage className="w-5 h-5" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="font-medium text-[#0A1530] truncate max-w-[260px]">
                          {item.filename}
                        </p>
                        <p className="text-[11px] font-mono text-[#5B6B86] truncate max-w-[260px]">
                          {item.url.startsWith('blob:') ? 'Local session upload' : item.url}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Badge tone="neutral">{item.mimeType}</Badge>
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-[#4C5E7D] tabular-nums whitespace-nowrap">
                    {formatBytes(item.sizeBytes)}
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-[#5B6B86] tabular-nums whitespace-nowrap">
                    {item.uploadedAt}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <Button size="sm" variant="secondary" onClick={() => handleCopy(item.url)}>
                      <Copy className="w-3 h-3" aria-hidden="true" />
                      <span>Copy URL</span>
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
