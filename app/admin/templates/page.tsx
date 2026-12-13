'use client';

import React, { useMemo, useState } from 'react';
import { Check, Code2, Copy, FileText, Mail, Monitor, Smartphone } from 'lucide-react';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import { Badge, Button, FormField, Input, PageHeader, Select } from '@/components/admin/ui';
import {
  DEFAULT_EMAIL_VARS,
  EMAIL_TEMPLATES,
  interpolateTemplate,
  renderEmailHtml,
  type EmailMergeVars,
  type EmailTemplate,
} from '@/lib/admin/email-templates';

const CATEGORIES: { id: 'all' | EmailTemplate['category']; label: string }[] = [
  { id: 'all', label: 'All (8)' },
  { id: 'health_check', label: 'Health check' },
  { id: 'sales', label: 'Sales' },
  { id: 'onboarding', label: 'Onboarding' },
  { id: 'billing', label: 'Billing' },
  { id: 'retention', label: 'Retention' },
];

export default function EmailTemplatesPage() {
  const { state, pushToast } = useAdminStore();
  const [category, setCategory] = useState<'all' | EmailTemplate['category']>('all');
  const [selectedId, setSelectedId] = useState(EMAIL_TEMPLATES[0].id);
  const [lang, setLang] = useState<'ja' | 'en'>('ja');
  const [mode, setMode] = useState<'preview' | 'text' | 'html'>('preview');
  const [widthMode, setWidthMode] = useState<'desktop' | 'mobile'>('desktop');
  const [vars, setVars] = useState<EmailMergeVars>(DEFAULT_EMAIL_VARS);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const visibleTemplates = useMemo(
    () => (category === 'all' ? EMAIL_TEMPLATES : EMAIL_TEMPLATES.filter((t) => t.category === category)),
    [category]
  );

  const active = useMemo(
    () => EMAIL_TEMPLATES.find((t) => t.id === selectedId) ?? EMAIL_TEMPLATES[0],
    [selectedId]
  );

  const resolvedSubject = useMemo(
    () => interpolateTemplate(active.subject[lang], vars),
    [active, lang, vars]
  );
  const resolvedBody = useMemo(
    () => interpolateTemplate(active.body[lang], vars),
    [active, lang, vars]
  );
  const resolvedHtml = useMemo(() => renderEmailHtml(active, lang, vars), [active, lang, vars]);

  const copyValue = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      pushToast('success', `${label} copied`);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      pushToast('error', 'Clipboard copy failed');
    }
  };

  const autofillFromLead = (leadId: string) => {
    const lead = state.leads.find((l) => l.id === leadId);
    if (!lead) return;
    setVars((prev) => ({
      ...prev,
      companyName: lead.company,
      recipientName: lead.contactName || prev.recipientName,
      domain: lead.websiteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '') || prev.domain,
    }));
    pushToast('info', `Filled merge tags from ${lead.company}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Email templates"
        description="Ready-to-send bilingual client emails with live CRM merge tags and HTML export."
        actions={
          <div className="inline-flex items-center rounded-lg border border-[#C9D8F5] bg-white p-0.5">
            {(['ja', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold uppercase cursor-pointer ${
                  lang === code ? 'bg-[#0A1530] text-white' : 'text-[#5B6B86]'
                }`}
              >
                {code === 'ja' ? '日本語' : 'English'}
              </button>
            ))}
          </div>
        }
      />

      {/* Category Filter Row */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={`h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              category === c.id
                ? 'bg-[#2A6BFF] text-white'
                : 'bg-white border border-[#D4E0F5] text-[#4C5E7D] hover:text-[#0A1530]'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Template Selector Rail */}
        <aside className="lg:col-span-4 space-y-2.5">
          {visibleTemplates.map((tpl) => {
            const selected = tpl.id === active.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setSelectedId(tpl.id)}
                className={`w-full text-left rounded-xl border p-3.5 transition-all cursor-pointer space-y-1 ${
                  selected
                    ? 'border-[#2A6BFF] bg-white shadow-[0_6px_22px_-12px_rgba(42,107,255,0.45)]'
                    : 'border-[#D4E0F5] bg-white/80 hover:border-[#8FB2F0] hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge tone={selected ? 'brand' : 'neutral'}>
                    {tpl.categoryLabel[lang]}
                  </Badge>
                </div>
                <p className="text-sm font-semibold text-[#0A1530] pt-0.5">{tpl.name[lang]}</p>
                <p className="text-xs text-[#5B6B86] line-clamp-2">{tpl.description[lang]}</p>
              </button>
            );
          })}
        </aside>

        {/* Live Preview & Merge Tag Panel */}
        <div className="lg:col-span-8 space-y-5">
          {/* Quick Merge Tag Strip */}
          <section className="rounded-2xl border border-[#D4E0F5] bg-white p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-[#5B6B86]">
                Merge fields
              </h2>
              <div className="w-full sm:w-64">
                <Select
                  aria-label="Autofill from CRM lead"
                  defaultValue=""
                  onChange={(e) => autofillFromLead(e.target.value)}
                  className="!h-8 !text-xs"
                >
                  <option value="">Autofill from CRM lead...</option>
                  {state.leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.company}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <FormField label="Company" htmlFor="mv-company">
                <Input
                  id="mv-company"
                  className="!h-8 !text-xs"
                  value={vars.companyName}
                  onChange={(e) => setVars({ ...vars, companyName: e.target.value })}
                />
              </FormField>
              <FormField label="Recipient" htmlFor="mv-recipient">
                <Input
                  id="mv-recipient"
                  className="!h-8 !text-xs"
                  value={vars.recipientName}
                  onChange={(e) => setVars({ ...vars, recipientName: e.target.value })}
                />
              </FormField>
              <FormField label="Domain" htmlFor="mv-domain">
                <Input
                  id="mv-domain"
                  className="!h-8 !text-xs"
                  value={vars.domain}
                  onChange={(e) => setVars({ ...vars, domain: e.target.value })}
                />
              </FormField>
              <FormField label="Amount" htmlFor="mv-amount">
                <Input
                  id="mv-amount"
                  className="!h-8 !text-xs"
                  value={vars.amount}
                  onChange={(e) => setVars({ ...vars, amount: e.target.value })}
                />
              </FormField>
              <FormField label="Doc No." htmlFor="mv-doc">
                <Input
                  id="mv-doc"
                  className="!h-8 !text-xs font-mono-code"
                  value={vars.documentNumber}
                  onChange={(e) => setVars({ ...vars, documentNumber: e.target.value })}
                />
              </FormField>
              <FormField label="Due / Valid" htmlFor="mv-due">
                <Input
                  id="mv-due"
                  className="!h-8 !text-xs font-mono-code"
                  value={vars.dueDate}
                  onChange={(e) => setVars({ ...vars, dueDate: e.target.value })}
                />
              </FormField>
              <FormField label="Grade" htmlFor="mv-grade">
                <Input
                  id="mv-grade"
                  className="!h-8 !text-xs font-mono-code"
                  value={vars.grade}
                  onChange={(e) => setVars({ ...vars, grade: e.target.value })}
                />
              </FormField>
              <FormField label="Sender" htmlFor="mv-sender">
                <Input
                  id="mv-sender"
                  className="!h-8 !text-xs"
                  value={vars.senderName}
                  onChange={(e) => setVars({ ...vars, senderName: e.target.value })}
                />
              </FormField>
            </div>
          </section>

          {/* Preview Canvas */}
          <section className="rounded-2xl border border-[#D4E0F5] bg-white overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#E3ECFA] bg-[#F8FAFE]">
              <div className="inline-flex items-center rounded-lg border border-[#C9D8F5] bg-white p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setMode('preview')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                    mode === 'preview' ? 'bg-[#0A1530] text-white' : 'text-[#5B6B86]'
                  }`}
                >
                  <Mail className="w-3 h-3" aria-hidden="true" />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('text')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                    mode === 'text' ? 'bg-[#0A1530] text-white' : 'text-[#5B6B86]'
                  }`}
                >
                  <FileText className="w-3 h-3" aria-hidden="true" />
                  <span>Plain text</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('html')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                    mode === 'html' ? 'bg-[#0A1530] text-white' : 'text-[#5B6B86]'
                  }`}
                >
                  <Code2 className="w-3 h-3" aria-hidden="true" />
                  <span>HTML</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {mode === 'preview' && (
                  <div className="hidden sm:inline-flex items-center rounded-lg border border-[#C9D8F5] bg-white p-0.5 mr-1">
                    <button
                      type="button"
                      aria-label="Desktop width"
                      onClick={() => setWidthMode('desktop')}
                      className={`p-1 rounded cursor-pointer ${
                        widthMode === 'desktop' ? 'bg-[#EAF1FC] text-[#0A1530]' : 'text-[#7A8BA8]'
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Mobile width"
                      onClick={() => setWidthMode('mobile')}
                      className={`p-1 rounded cursor-pointer ${
                        widthMode === 'mobile' ? 'bg-[#EAF1FC] text-[#0A1530]' : 'text-[#7A8BA8]'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => copyValue('subject', resolvedSubject, 'Subject')}
                >
                  {copiedKey === 'subject' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>Subject</span>
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => copyValue('text', `${resolvedSubject}\n\n${resolvedBody}`, 'Email text')}
                >
                  {copiedKey === 'text' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>Copy text</span>
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => copyValue('html', resolvedHtml, 'HTML')}
                >
                  {copiedKey === 'html' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>Copy HTML</span>
                </Button>
              </div>
            </div>

            <div className="px-5 py-3 border-b border-[#E9F0FA] text-xs space-y-1 bg-white">
              <div className="flex gap-2">
                <span className="text-[#7A8BA8] w-14 shrink-0">Subject:</span>
                <span className="font-semibold text-[#0A1530]">{resolvedSubject}</span>
              </div>
              <div className="flex gap-2">
                <span className="text-[#7A8BA8] w-14 shrink-0">From:</span>
                <span className="text-[#4C5E7D]">{vars.senderName} &lt;hello@mirailab.jp&gt;</span>
              </div>
            </div>

            <div className="p-5 bg-[#EEF3FB]">
              {mode === 'preview' && (
                <div
                  className={`mx-auto transition-all duration-200 rounded-xl border border-[#C9D8F5] bg-white overflow-hidden shadow-sm ${
                    widthMode === 'mobile' ? 'max-w-[360px]' : 'max-w-[620px]'
                  }`}
                >
                  <div
                    className="px-6 py-5 text-white"
                    style={{
                      background: 'linear-gradient(135deg,#030916 0%,#071430 65%,#0D2A6B 100%)',
                      borderBottom: '2px solid #269AD9',
                    }}
                  >
                    <p className="font-display text-xs font-semibold tracking-[0.2em]">MIRAI LAB</p>
                    <p className="text-[11px] text-[#7FA6FF] mt-0.5">
                      Engineering · Security · Japanese AI
                    </p>
                  </div>
                  <div className="p-6 text-[13px] leading-[1.85] text-[#1E293B] whitespace-pre-line">
                    {resolvedBody}
                    <div className="mt-6">
                      <span className="inline-flex items-center rounded-lg bg-[#2A6BFF] px-4 py-2.5 text-xs font-semibold text-white">
                        {active.ctaLabel[lang]} →
                      </span>
                    </div>
                  </div>
                  <div className="bg-[#F8FAFE] border-t border-[#E3ECFA] px-6 py-3.5 text-[11px] text-[#5B6B86]">
                    MIRAI Lab · Shibuya-ku, Tokyo · hello@mirailab.jp
                  </div>
                </div>
              )}

              {mode === 'text' && (
                <pre className="whitespace-pre-wrap rounded-xl bg-white border border-[#C9D8F5] p-5 text-xs leading-relaxed text-[#0A1530] font-body">
                  {resolvedBody}
                </pre>
              )}

              {mode === 'html' && (
                <pre className="whitespace-pre-wrap rounded-xl bg-[#040C1E] text-[#DCE7FA] p-4 text-[11px] leading-relaxed font-mono-code overflow-x-auto max-h-[520px]">
                  {resolvedHtml}
                </pre>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
