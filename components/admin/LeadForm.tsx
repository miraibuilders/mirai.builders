'use client';

import React, { useState } from 'react';
import { Button, ErrorSummary, FormField, Input, Select, Textarea } from '@/components/admin/ui';
import type { Lead, LeadPain, LeadSegment, LeadStage } from '@/lib/admin/types';

export interface LeadFormValues {
  company: string;
  websiteUrl: string;
  segment: LeadSegment;
  pain: LeadPain;
  reachability: string;
  sizeProxy: string;
  stage: LeadStage;
  score: number;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  nextStep: string;
  nextDate: string;
  note: string;
}

export function LeadForm({
  initial,
  hiddenId,
  submitLabel,
  onSubmit,
}: {
  initial?: Partial<Lead>;
  hiddenId?: string;
  submitLabel: string;
  onSubmit: (values: LeadFormValues) => void;
}) {
  const [values, setValues] = useState<LeadFormValues>({
    company: initial?.company ?? '',
    websiteUrl: initial?.websiteUrl ?? '',
    segment: initial?.segment ?? 'manufacturing',
    pain: initial?.pain ?? 'legacy_system',
    reachability: initial?.reachability ?? 'direct_email',
    sizeProxy: initial?.sizeProxy ?? '30',
    stage: initial?.stage ?? 'new',
    score: initial?.score ?? 72,
    contactName: initial?.contactName ?? '',
    contactEmail: initial?.contactEmail ?? '',
    contactPhone: initial?.contactPhone ?? '',
    nextStep: initial?.nextStep ?? '',
    nextDate: initial?.nextDate ?? '2026-12-18',
    note: initial?.note ?? '',
  });
  const [errors, setErrors] = useState<{ field: string; message: string }[]>([]);

  const fieldError = (name: string) => errors.find((e) => e.field === name)?.message;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { field: string; message: string }[] = [];
    if (!values.company.trim()) {
      errs.push({ field: 'company', message: 'Company name is required.' });
    }
    if (
      values.websiteUrl.trim() &&
      !/^https?:\/\/.+\..+/i.test(values.websiteUrl.trim())
    ) {
      errs.push({ field: 'websiteUrl', message: 'Website must be a full URL.' });
    }
    setErrors(errs);
    if (errs.length > 0) return;
    onSubmit(values);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
      {hiddenId && <input type="hidden" name="id" value={hiddenId} />}
      <ErrorSummary errors={errors} />

      {/* Company */}
      <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0A1530]">Company</h2>
          <p className="text-xs text-[#5B6B86]">Core organization details and primary contact.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            label="Company name"
            htmlFor="lead-company"
            required
            error={fieldError('company')}
          >
            <Input
              id="lead-company"
              name="company"
              required
              value={values.company}
              onChange={(e) => setValues({ ...values, company: e.target.value })}
              placeholder="株式会社サンプル"
              aria-invalid={Boolean(fieldError('company')) || undefined}
            />
          </FormField>

          <FormField
            label="Website URL"
            htmlFor="lead-website"
            optional
            help="Include https:// so passive scans can target it."
            error={fieldError('websiteUrl')}
          >
            <Input
              id="lead-website"
              name="websiteUrl"
              type="url"
              value={values.websiteUrl}
              onChange={(e) => setValues({ ...values, websiteUrl: e.target.value })}
              placeholder="https://example.co.jp"
              aria-invalid={Boolean(fieldError('websiteUrl')) || undefined}
            />
          </FormField>

          <FormField label="Contact name" htmlFor="lead-contact-name" optional>
            <Input
              id="lead-contact-name"
              name="contactName"
              value={values.contactName}
              onChange={(e) => setValues({ ...values, contactName: e.target.value })}
              placeholder="山田 太郎"
            />
          </FormField>

          <FormField label="Contact email" htmlFor="lead-contact-email" optional>
            <Input
              id="lead-contact-email"
              name="contactEmail"
              type="email"
              value={values.contactEmail}
              onChange={(e) => setValues({ ...values, contactEmail: e.target.value })}
              placeholder="yamada@example.co.jp"
            />
          </FormField>

          <FormField label="Phone" htmlFor="lead-contact-phone" optional>
            <Input
              id="lead-contact-phone"
              name="contactPhone"
              value={values.contactPhone}
              onChange={(e) => setValues({ ...values, contactPhone: e.target.value })}
              placeholder="03-0000-0000"
            />
          </FormField>
        </div>
      </section>

      {/* Qualification */}
      <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0A1530]">Qualification</h2>
          <p className="text-xs text-[#5B6B86]">Industry segment, primary pain point, and fit signals.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Segment" htmlFor="lead-segment">
            <Select
              id="lead-segment"
              name="segment"
              value={values.segment}
              onChange={(e) => setValues({ ...values, segment: e.target.value as LeadSegment })}
            >
              <option value="manufacturing">manufacturing</option>
              <option value="professional_office">professional_office</option>
              <option value="logistics">logistics</option>
              <option value="healthcare">healthcare</option>
              <option value="retail_ec">retail_ec</option>
              <option value="saas_b2b">saas_b2b</option>
            </Select>
          </FormField>

          <FormField label="Primary pain" htmlFor="lead-pain">
            <Select
              id="lead-pain"
              name="pain"
              value={values.pain}
              onChange={(e) => setValues({ ...values, pain: e.target.value as LeadPain })}
            >
              <option value="legacy_system">legacy_system</option>
              <option value="security_risk">security_risk</option>
              <option value="slow_web">slow_web</option>
              <option value="manual_ops">manual_ops</option>
              <option value="ai_adoption">ai_adoption</option>
            </Select>
          </FormField>

          <FormField label="Reachability" htmlFor="lead-reachability">
            <Select
              id="lead-reachability"
              name="reachability"
              value={values.reachability}
              onChange={(e) => setValues({ ...values, reachability: e.target.value })}
            >
              <option value="direct_email">direct_email</option>
              <option value="referral">referral</option>
              <option value="web_form">web_form</option>
              <option value="phone_and_email">phone_and_email</option>
            </Select>
          </FormField>

          <FormField label="Size proxy" htmlFor="lead-size" help="Approximate headcount or scale tier (1–500).">
            <Input
              id="lead-size"
              name="sizeProxy"
              value={values.sizeProxy}
              onChange={(e) => setValues({ ...values, sizeProxy: e.target.value })}
              placeholder="5"
            />
          </FormField>
        </div>
      </section>

      {/* Follow-up */}
      <section className="rounded-2xl border border-[#D4E0F5] bg-white p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[#0A1530]">Follow-up</h2>
          <p className="text-xs text-[#5B6B86]">Define the immediate concrete action and context notes.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Next step" htmlFor="lead-next-step">
            <Input
              id="lead-next-step"
              name="nextStep"
              value={values.nextStep}
              onChange={(e) => setValues({ ...values, nextStep: e.target.value })}
              placeholder="Send quote"
            />
          </FormField>

          <FormField label="Next date" htmlFor="lead-next-date">
            <Input
              id="lead-next-date"
              name="nextDate"
              type="date"
              value={values.nextDate}
              onChange={(e) => setValues({ ...values, nextDate: e.target.value })}
            />
          </FormField>
        </div>

        <FormField label="Notes" htmlFor="lead-note" optional>
          <Textarea
            id="lead-note"
            name="note"
            rows={4}
            value={values.note}
            onChange={(e) => setValues({ ...values, note: e.target.value })}
            placeholder="Technical constraints, stack hints, stakeholder priorities..."
          />
        </FormField>
      </section>

      <div className="flex items-center justify-end gap-2.5">
        <Button type="submit" variant="primary">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
