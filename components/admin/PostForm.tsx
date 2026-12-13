'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, AlertCircle, Globe, Sparkles, Eye, PenLine, Send } from 'lucide-react';
import type { CmsPost } from '@/lib/admin/types';
import { generateSlug } from '@/lib/admin/math';
import { isAdminRole } from '@/lib/admin/navigation';
import { useAdminStore } from './AdminStoreProvider';
import {
  Badge,
  Button,
  ButtonLink,
  ErrorSummary,
  FormField,
  Input,
  Textarea,
} from './ui';

interface PostFormProps {
  mode: 'create' | 'edit';
  initialPost?: CmsPost;
}

function SimpleMarkdownPreview({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (key: string) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={key} className="list-disc pl-5 space-y-1">
        {listItems.map((item, idx) => (
          <li key={idx} className="leading-relaxed">
            {item}
          </li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`ul-${idx}`);
      return;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      listItems.push(line.slice(2));
      return;
    }
    flushList(`ul-${idx}`);
    if (line.startsWith('### ')) {
      blocks.push(<h3 key={idx} className="text-base font-semibold pt-2">{line.slice(4)}</h3>);
    } else if (line.startsWith('## ')) {
      blocks.push(<h2 key={idx} className="text-lg font-semibold pt-3">{line.slice(3)}</h2>);
    } else if (line.startsWith('# ')) {
      blocks.push(<h1 key={idx} className="text-xl font-semibold pt-1">{line.slice(2)}</h1>);
    } else if (line.startsWith('> ')) {
      blocks.push(
        <blockquote key={idx} className="border-l-2 border-[#2A6BFF] pl-3.5 text-[#4C5E7D] italic">
          {line.slice(2)}
        </blockquote>
      );
    } else {
      blocks.push(<p key={idx} className="leading-relaxed">{line}</p>);
    }
  });
  flushList('ul-end');

  return <>{blocks}</>;
}

export default function PostForm({ mode, initialPost }: PostFormProps) {
  const router = useRouter();
  const { user, createPost, updatePost, publishPost } = useAdminStore();
  const canPublish = user ? isAdminRole(user.role) : false;
  const readOnly = user?.role === 'viewer';

  const [title, setTitle] = useState(initialPost?.title ?? '');
  const [slug, setSlug] = useState(initialPost?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initialPost?.slug));
  const [bodyMd, setBodyMd] = useState(initialPost?.bodyMd ?? '');
  const [seoTitle, setSeoTitle] = useState(initialPost?.seoTitle ?? '');
  const [seoDescription, setSeoDescription] = useState(initialPost?.seoDescription ?? '');
  const [faqJsonLd, setFaqJsonLd] = useState(initialPost?.faqJsonLd ?? '');
  const [editorTab, setEditorTab] = useState<'write' | 'preview'>('write');
  const [errors, setErrors] = useState<{ field: string; message: string }[]>([]);

  const jsonCheck = useMemo(() => {
    const trimmed = faqJsonLd.trim();
    if (!trimmed) return { status: 'empty' as const, message: 'Optional structured FAQ schema' };
    try {
      JSON.parse(trimmed);
      return { status: 'valid' as const, message: 'Valid JSON-LD syntax' };
    } catch (err) {
      return {
        status: 'invalid' as const,
        message: err instanceof Error ? err.message : 'Invalid JSON',
      };
    }
  }, [faqJsonLd]);

  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (!slugTouched && mode === 'create') {
      setSlug(generateSlug(value));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;

    const nextErrors: { field: string; message: string }[] = [];
    if (!title.trim()) {
      nextErrors.push({ field: 'title', message: 'Title is required.' });
    }
    const resolvedSlug = slug.trim() || generateSlug(title);
    if (!/^[a-z0-9-]+$/.test(resolvedSlug)) {
      nextErrors.push({
        field: 'slug',
        message: 'Slug must use lowercase letters, numbers, and hyphens only.',
      });
    }
    if (!bodyMd.trim()) {
      nextErrors.push({ field: 'bodyMd', message: 'Body content is required.' });
    }
    if (jsonCheck.status === 'invalid') {
      nextErrors.push({ field: 'faqJsonLd', message: `FAQ JSON-LD is invalid: ${jsonCheck.message}` });
    }

    if (nextErrors.length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors([]);
    if (mode === 'create') {
      const created = createPost({
        title: title.trim(),
        slug: resolvedSlug,
        bodyMd,
        seoTitle: seoTitle.trim() || title.trim(),
        seoDescription: seoDescription.trim(),
        faqJsonLd: faqJsonLd.trim(),
      });
      router.push(`/cms/posts/${created.id}/edit`);
    } else if (initialPost) {
      updatePost(initialPost.id, {
        title: title.trim(),
        slug: resolvedSlug,
        bodyMd,
        seoTitle: seoTitle.trim() || title.trim(),
        seoDescription: seoDescription.trim(),
        faqJsonLd: faqJsonLd.trim(),
      });
    }
  };

  const fieldError = (field: string) => errors.find((e) => e.field === field)?.message;

  const previewTitle = (seoTitle.trim() || title.trim() || 'Untitled article') + ' | Mirai Lab';
  const previewSlug = slug.trim() || 'article-slug';
  const previewDesc =
    seoDescription.trim() ||
    bodyMd
      .replace(/[#>*`_\-\[\]]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 155) ||
    'Add a concise meta description to control how this article appears in search results.';

  const titleLen = seoTitle.trim().length || title.trim().length;
  const descLen = seoDescription.trim().length;

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <ErrorSummary errors={errors} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Main content column */}
        <div className="xl:col-span-8 space-y-5">
          <section className="rounded-xl border border-[#D4E0F5] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#0A1530]">Article content</h2>
              {initialPost && (
                <Badge tone={initialPost.status === 'published' ? 'success' : 'warning'}>
                  {initialPost.status}
                </Badge>
              )}
            </div>

            <FormField label="Title" htmlFor="post-title" required error={fieldError('title')}>
              <Input
                id="post-title"
                name="title"
                value={title}
                disabled={readOnly}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Zero-Downtime Legacy Cloud Migration Checklist"
              />
            </FormField>

            <FormField
              label="URL slug"
              htmlFor="post-slug"
              required
              help={`Public path: https://mirailab.jp/journal/${previewSlug}`}
              error={fieldError('slug')}
            >
              <div className="flex gap-2">
                <Input
                  id="post-slug"
                  name="slug"
                  value={slug}
                  disabled={readOnly}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase());
                  }}
                  placeholder="zero-downtime-migration"
                  className="font-mono text-xs"
                />
                {!readOnly && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="md"
                    onClick={() => {
                      setSlugTouched(true);
                      setSlug(generateSlug(title));
                    }}
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Auto</span>
                  </Button>
                )}
              </div>
            </FormField>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="post-body" className="text-xs font-semibold text-[#1B2B4B]">
                  Body (Markdown) <span className="text-rose-600">*</span>
                </label>
                <div
                  role="group"
                  aria-label="Editor view"
                  className="inline-flex rounded-lg border border-[#C9D8F5] bg-[#F5F8FD] p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={editorTab === 'write'}
                    onClick={() => setEditorTab('write')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                      editorTab === 'write'
                        ? 'bg-white text-[#0A1530] shadow-xs'
                        : 'text-[#5B6B86] hover:text-[#0A1530]'
                    }`}
                  >
                    <PenLine className="w-3 h-3" aria-hidden="true" />
                    <span>Write</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={editorTab === 'preview'}
                    onClick={() => setEditorTab('preview')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                      editorTab === 'preview'
                        ? 'bg-white text-[#0A1530] shadow-xs'
                        : 'text-[#5B6B86] hover:text-[#0A1530]'
                    }`}
                  >
                    <Eye className="w-3 h-3" aria-hidden="true" />
                    <span>Preview</span>
                  </button>
                </div>
              </div>

              {editorTab === 'write' ? (
                <Textarea
                  id="post-body"
                  name="body_md"
                  rows={14}
                  value={bodyMd}
                  disabled={readOnly}
                  onChange={(e) => setBodyMd(e.target.value)}
                  placeholder="## Overview&#10;&#10;Write clear, technical guidance in Markdown..."
                  className="font-mono text-[13px]"
                />
              ) : (
                <div className="min-h-[300px] rounded-lg border border-[#C9D8F5] bg-[#FAFCFF] p-5 text-sm text-[#0A1530] space-y-3 [&_h1]:text-xl [&_h1]:font-semibold [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:pt-2 [&_h3]:text-base [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:leading-relaxed [&_code]:rounded [&_code]:bg-[#E8F0FC] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_blockquote]:border-l-2 [&_blockquote]:border-[#2A6BFF] [&_blockquote]:pl-3.5 [&_blockquote]:text-[#4C5E7D]">
                  {bodyMd.trim() ? (
                    <SimpleMarkdownPreview content={bodyMd} />
                  ) : (
                    <p className="text-[#7A8BA8] italic">Nothing to preview yet.</p>
                  )}
                </div>
              )}
              {fieldError('bodyMd') && (
                <p role="alert" className="text-xs text-rose-600 font-medium">
                  {fieldError('bodyMd')}
                </p>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-[#D4E0F5] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#0A1530]">FAQ JSON-LD</h2>
                <p className="text-xs text-[#5B6B86] mt-0.5">
                  Optional Schema.org FAQPage structured data injected in the article head.
                </p>
              </div>
              {jsonCheck.status === 'valid' && (
                <Badge tone="success">
                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                  <span>Valid JSON</span>
                </Badge>
              )}
              {jsonCheck.status === 'invalid' && (
                <Badge tone="danger">
                  <AlertCircle className="w-3 h-3" aria-hidden="true" />
                  <span>Syntax error</span>
                </Badge>
              )}
            </div>

            <FormField
              label="Structured JSON payload"
              htmlFor="post-faq"
              optional
              help={jsonCheck.status === 'invalid' ? undefined : jsonCheck.message}
              error={
                fieldError('faqJsonLd') ??
                (jsonCheck.status === 'invalid' ? jsonCheck.message : undefined)
              }
            >
              <Textarea
                id="post-faq"
                name="faq_json_ld"
                rows={7}
                value={faqJsonLd}
                disabled={readOnly}
                onChange={(e) => setFaqJsonLd(e.target.value)}
                placeholder={'{\n  "@context": "https://schema.org",\n  "@type": "FAQPage",\n  "mainEntity": []\n}'}
                className="font-mono text-xs"
              />
            </FormField>
          </section>
        </div>

        {/* SEO & SERP preview rail */}
        <div className="xl:col-span-4 space-y-5">
          <section className="rounded-xl border border-[#D4E0F5] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
            <h2 className="text-sm font-semibold text-[#0A1530]">SEO metadata</h2>

            <FormField
              label="SEO title"
              htmlFor="post-seo-title"
              optional
              help={`${titleLen} / 60 recommended characters`}
            >
              <Input
                id="post-seo-title"
                name="seo_title"
                value={seoTitle}
                disabled={readOnly}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder={title || 'Defaults to article title'}
              />
            </FormField>

            <FormField
              label="Meta description"
              htmlFor="post-seo-desc"
              optional
              help={`${descLen} / 160 recommended characters`}
            >
              <Textarea
                id="post-seo-desc"
                name="seo_description"
                rows={4}
                value={seoDescription}
                disabled={readOnly}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="Summarize the takeaway for Japanese SMB IT leaders..."
              />
            </FormField>

            <div className="pt-2 border-t border-[#E6EEF9] space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6B86]">
                <Globe className="w-3.5 h-3.5 text-[#2A6BFF]" aria-hidden="true" />
                <span>Search snippet preview</span>
              </div>
              <div className="rounded-lg border border-[#DCE6F7] bg-[#FAFCFF] p-3.5 space-y-1">
                <p className="text-[11px] text-[#3C5070] truncate">
                  mirailab.jp &rsaquo; journal &rsaquo; {previewSlug}
                </p>
                <p className="text-[15px] font-medium text-[#1A0DAB] leading-snug line-clamp-2">
                  {previewTitle}
                </p>
                <p className="text-xs text-[#4D5156] leading-relaxed line-clamp-3">
                  {previewDesc}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-[#D4E0F5] bg-white p-5 space-y-3 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
            <h2 className="text-sm font-semibold text-[#0A1530]">Actions</h2>
            {initialPost && (
              <dl className="text-xs text-[#5B6B86] space-y-1.5 pb-2 border-b border-[#E6EEF9]">
                <div className="flex justify-between gap-2">
                  <dt>Author</dt>
                  <dd className="font-medium text-[#0A1530]">{initialPost.authorName}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Last updated</dt>
                  <dd className="font-mono text-[#0A1530] tabular-nums">{initialPost.updatedAt}</dd>
                </div>
              </dl>
            )}

            <div className="flex flex-col gap-2">
              {!readOnly && (
                <Button type="submit" variant="primary" className="w-full">
                  {mode === 'create' ? 'Create draft' : 'Save draft'}
                </Button>
              )}
              {mode === 'edit' && initialPost && initialPost.status === 'draft' && canPublish && (
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => publishPost(initialPost.id)}
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Publish now</span>
                </Button>
              )}
              <ButtonLink href="/cms" variant="ghost" className="w-full">
                Back to CMS
              </ButtonLink>
            </div>
          </section>
        </div>
      </div>
    </form>
  );
}
