'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, FileText } from 'lucide-react';
import {
  Banner,
  Button,
  FormField,
  Input,
  Select,
  Textarea,
} from '@/components/admin/ui';
import { PublicFrame } from '@/components/leadbot/PublicFrame';
import { useLeadBotStore } from '@/components/leadbot/LeadBotStoreProvider';
import { AuthWorkspacesProvider } from '@/components/providers/AuthWorkspacesProvider';
import { useLocale } from '@/components/providers/LocaleProvider';
import type { CountryCode, PrivacyRequest } from '@/lib/leadbot/types';

function PrivacyRequestContent() {
  const { locale } = useLocale();
  const { submitPrivacyRequest } = useLeadBotStore();

  const [country, setCountry] = useState<CountryCode>('JP');
  const [requestType, setRequestType] = useState<PrivacyRequest['requestType']>('erasure');
  const [organizationName, setOrganizationName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [corporateNumber, setCorporateNumber] = useState('');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState<PrivacyRequest | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!organizationName.trim() || !contactEmail.includes('@') || !details.trim()) {
      setError(
        locale === 'ja'
          ? '法人名・メールアドレス・請求内容をすべてご入力ください。'
          : 'Organization name, email, and request details are required.'
      );
      return;
    }
    try {
      const created = await submitPrivacyRequest({
        country,
        requestType,
        organizationName,
        contactEmail,
        corporateNumber,
        details,
      });
      setError('');
      setSubmitted(created as any);
    } catch (err: any) {
      setError(err?.message || 'Failed to submit request');
    }
  };

  return (
    <PublicFrame
      title={locale === 'ja' ? 'データ開示・訂正・削除請求 (/privacy/request)' : 'Privacy & Data Rights Request (/privacy/request)'}
      subtitle={
        locale === 'ja'
          ? '14日以内の対応期限（SLA）を設定し、法務管理キューへ即時起票します。URLに個人情報は含めません。'
          : 'Requests enter our 14-day statutory SLA queue immediately without exposing PII in URLs.'
      }
    >
      {submitted ? (
        <div className="space-y-4">
          <Banner tone="success" title={locale === 'ja' ? '請求を受理しました' : 'Privacy request logged'}>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Ref: <strong className="font-mono-code">{submitted.id}</strong> · Due by{' '}
                <strong className="font-mono-code">{submitted.dueAt}</strong> (14-day SLA)
              </span>
            </span>
          </Banner>
          <Button variant="secondary" onClick={() => setSubmitted(null)}>
            {locale === 'ja' ? '別の請求を作成する' : 'Submit another request'}
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <Banner tone="danger">{error}</Banner>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label={locale === 'ja' ? '管轄国・地域' : 'Jurisdiction'} htmlFor="pr-country" required>
              <Select
                id="pr-country"
                value={country}
                onChange={(e) => setCountry(e.target.value as CountryCode)}
              >
                <option value="JP">JP — Japan (APPI)</option>
                <option value="DE">DE — Germany (GDPR)</option>
                <option value="US">US — United States</option>
              </Select>
            </FormField>
            <FormField label={locale === 'ja' ? '請求種別' : 'Request type'} htmlFor="pr-type" required>
              <Select
                id="pr-type"
                value={requestType}
                onChange={(e) => setRequestType(e.target.value as PrivacyRequest['requestType'])}
              >
                <option value="erasure">{locale === 'ja' ? '削除請求 (Erasure)' : 'Erasure'}</option>
                <option value="access">{locale === 'ja' ? '開示請求 (Access)' : 'Access'}</option>
                <option value="rectification">{locale === 'ja' ? '訂正請求 (Rectification)' : 'Rectification'}</option>
                <option value="objection">{locale === 'ja' ? '利用停止・異議 (Objection)' : 'Objection'}</option>
              </Select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label={locale === 'ja' ? '法人名・組織名' : 'Organization name'} htmlFor="pr-org" required>
              <Input
                id="pr-org"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="株式会社サンプル"
              />
            </FormField>
            <FormField label={locale === 'ja' ? 'ご連絡先メール' : 'Contact email'} htmlFor="pr-email" required>
              <Input
                id="pr-email"
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="privacy@company.co.jp"
              />
            </FormField>
          </div>

          <FormField
            label={locale === 'ja' ? '法人番号 / 登記番号（任意）' : 'Corporate number (optional)'}
            htmlFor="pr-corp"
          >
            <Input
              id="pr-corp"
              value={corporateNumber}
              onChange={(e) => setCorporateNumber(e.target.value)}
              placeholder="1010401099812"
            />
          </FormField>

          <FormField label={locale === 'ja' ? '請求内容の詳細' : 'Request details'} htmlFor="pr-details" required>
            <Textarea
              id="pr-details"
              rows={4}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={
                locale === 'ja'
                  ? '削除・訂正を希望されるデータやドメインをご記入ください。'
                  : 'Specify corporate domain or record details for erasure/access.'
              }
            />
          </FormField>

          <Button type="submit" variant="primary" className="w-full">
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>{locale === 'ja' ? 'プライバシー請求を送信' : 'Submit privacy request'}</span>
          </Button>
        </form>
      )}

      <div className="pt-2 border-t border-[#E5EEFB] text-xs text-[#5B6B86]">
        <Link href="/privacy/leadbot" className="text-[#1F55D6] font-semibold hover:underline">
          ← {locale === 'ja' ? 'プライバシー方針に戻る' : 'Back to privacy documentation'}
        </Link>
      </div>
    </PublicFrame>
  );
}

export default function PrivacyRequestPage() {
  return (
    <AuthWorkspacesProvider>
      <PrivacyRequestContent />
    </AuthWorkspacesProvider>
  );
}
