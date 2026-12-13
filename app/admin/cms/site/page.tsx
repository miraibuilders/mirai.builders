'use client';

import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
import type { CaseStudySetting, PricingTierSetting, SiteSettings } from '@/lib/admin/types';
import { isAdminRole } from '@/lib/admin/navigation';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import {
  Banner,
  Button,
  ButtonLink,
  FormField,
  Input,
  PageHeader,
  Select,
  Textarea,
} from '@/components/admin/ui';

function moveItem<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const nextIdx = index + delta;
  if (nextIdx < 0 || nextIdx >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(index, 1);
  copy.splice(nextIdx, 0, item);
  return copy;
}

export default function SiteSettingsPage() {
  const { user, state, saveSiteSettings } = useAdminStore();
  const [draft, setDraft] = useState<SiteSettings>(() => state.siteSettings);
  const [localeTab, setLocaleTab] = useState<'ja' | 'en'>('ja');

  const admin = user ? isAdminRole(user.role) : false;

  if (!admin) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Site settings"
          description="Global bilingual contact information, hero copy, pricing tiers, and case studies."
        />
        <Banner tone="danger" title="Admin access required">
          Only users with the Admin role can modify global site settings. Switch your preview role in the top-right account menu to edit.
        </Banner>
        <ButtonLink href="/cms" variant="secondary">
          Back to CMS
        </ButtonLink>
      </div>
    );
  }

  const updateField = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const updateTier = (index: number, patch: Partial<PricingTierSetting>) => {
    setDraft((prev) => ({
      ...prev,
      pricingTiers: prev.pricingTiers.map((tier, i) => (i === index ? { ...tier, ...patch } : tier)),
    }));
  };

  const addTier = () => {
    setDraft((prev) => ({
      ...prev,
      pricingTiers: [
        ...prev.pricingTiers,
        {
          id: `tier-${Date.now().toString(36)}`,
          nameJa: '',
          nameEn: '',
          price: '¥150,000 / mo',
          descriptionJa: '',
          descriptionEn: '',
        },
      ],
    }));
  };

  const updateCase = (index: number, patch: Partial<CaseStudySetting>) => {
    setDraft((prev) => ({
      ...prev,
      caseStudies: prev.caseStudies.map((cs, i) => (i === index ? { ...cs, ...patch } : cs)),
    }));
  };

  const addCase = () => {
    setDraft((prev) => ({
      ...prev,
      caseStudies: [
        ...prev.caseStudies,
        {
          id: `case-${Date.now().toString(36)}`,
          status: 'draft',
          titleJa: '',
          titleEn: '',
          summaryJa: '',
          summaryEn: '',
          imageUrl: '/images/hero-dawn.jpg',
        },
      ],
    }));
  };

  const handleTabKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next = localeTab === 'ja' ? 'en' : 'ja';
      setLocaleTab(next);
      const targetId = next === 'ja' ? 'ui-tab-ja' : 'ui-tab-en';
      window.document.getElementById(targetId)?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveSiteSettings(draft);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PageHeader
        title="Site settings"
        description="Manage bilingual marketing copy, contact details, service pricing tiers, and featured case studies."
        actions={
          <Button type="submit" variant="primary">
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>Save site settings</span>
          </Button>
        }
      />

      {/* Shared contact details */}
      <section className="rounded-xl border border-[#D4E0F5] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
        <h2 className="text-sm font-semibold text-[#0A1530]">Company contact details</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField label="Phone" htmlFor="site-phone">
            <Input
              id="site-phone"
              value={draft.phone}
              onChange={(e) => updateField('phone', e.target.value)}
            />
          </FormField>
          <FormField label="Email" htmlFor="site-email">
            <Input
              id="site-email"
              type="email"
              value={draft.email}
              onChange={(e) => updateField('email', e.target.value)}
            />
          </FormField>
          <FormField label="Lead offer price" htmlFor="site-offer-price">
            <Input
              id="site-offer-price"
              value={draft.offerPrice}
              onChange={(e) => updateField('offerPrice', e.target.value)}
            />
          </FormField>
        </div>
      </section>

      {/* Bilingual locale tabs */}
      <section className="rounded-xl border border-[#D4E0F5] bg-white overflow-hidden shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
        <div
          role="tablist"
          aria-label="Content language"
          onKeyDown={handleTabKeyDown}
          className="flex items-center gap-1 border-b border-[#D4E0F5] bg-[#F5F8FD] px-4 pt-3"
        >
          <button
            id="ui-tab-ja"
            type="button"
            role="tab"
            aria-selected={localeTab === 'ja'}
            aria-controls="ui-panel-ja"
            tabIndex={localeTab === 'ja' ? 0 : -1}
            onClick={() => setLocaleTab('ja')}
            className={`px-4 py-2 text-xs font-semibold rounded-t-lg border-t border-x transition-colors cursor-pointer ${
              localeTab === 'ja'
                ? 'bg-white text-[#0A1530] border-[#D4E0F5] -mb-px'
                : 'bg-transparent text-[#5B6B86] border-transparent hover:text-[#0A1530]'
            }`}
          >
            日本語
          </button>
          <button
            id="ui-tab-en"
            type="button"
            role="tab"
            aria-selected={localeTab === 'en'}
            aria-controls="ui-panel-en"
            tabIndex={localeTab === 'en' ? 0 : -1}
            onClick={() => setLocaleTab('en')}
            className={`px-4 py-2 text-xs font-semibold rounded-t-lg border-t border-x transition-colors cursor-pointer ${
              localeTab === 'en'
                ? 'bg-white text-[#0A1530] border-[#D4E0F5] -mb-px'
                : 'bg-transparent text-[#5B6B86] border-transparent hover:text-[#0A1530]'
            }`}
          >
            English
          </button>
        </div>

        {localeTab === 'ja' ? (
          <div id="ui-panel-ja" role="tabpanel" aria-labelledby="ui-tab-ja" className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Hero headline (JA)" htmlFor="hero-headline-ja">
                <Input
                  id="hero-headline-ja"
                  value={draft.heroHeadlineJa}
                  onChange={(e) => updateField('heroHeadlineJa', e.target.value)}
                />
              </FormField>
              <FormField label="Hero CTA label (JA)" htmlFor="hero-cta-ja">
                <Input
                  id="hero-cta-ja"
                  value={draft.heroCtaJa}
                  onChange={(e) => updateField('heroCtaJa', e.target.value)}
                />
              </FormField>
            </div>
            <FormField label="Hero subheadline (JA)" htmlFor="hero-sub-ja">
              <Textarea
                id="hero-sub-ja"
                rows={2}
                value={draft.heroSubheadlineJa}
                onChange={(e) => updateField('heroSubheadlineJa', e.target.value)}
              />
            </FormField>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Offer title (JA)" htmlFor="offer-name-ja">
                <Input
                  id="offer-name-ja"
                  value={draft.offerNameJa}
                  onChange={(e) => updateField('offerNameJa', e.target.value)}
                />
              </FormField>
              <FormField label="Office address (JA)" htmlFor="address-ja">
                <Input
                  id="address-ja"
                  value={draft.addressJa}
                  onChange={(e) => updateField('addressJa', e.target.value)}
                />
              </FormField>
            </div>
            <FormField label="Offer description (JA)" htmlFor="offer-desc-ja">
              <Textarea
                id="offer-desc-ja"
                rows={2}
                value={draft.offerDescriptionJa}
                onChange={(e) => updateField('offerDescriptionJa', e.target.value)}
              />
            </FormField>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Lead engineer name (JA)" htmlFor="author-name-ja">
                <Input
                  id="author-name-ja"
                  value={draft.authorNameJa}
                  onChange={(e) => updateField('authorNameJa', e.target.value)}
                />
              </FormField>
              <FormField label="Footer copyright (JA)" htmlFor="footer-ja">
                <Input
                  id="footer-ja"
                  value={draft.footerCopyrightJa}
                  onChange={(e) => updateField('footerCopyrightJa', e.target.value)}
                />
              </FormField>
            </div>
            <FormField label="About bio (JA)" htmlFor="author-bio-ja">
              <Textarea
                id="author-bio-ja"
                rows={2}
                value={draft.authorBioJa}
                onChange={(e) => updateField('authorBioJa', e.target.value)}
              />
            </FormField>
          </div>
        ) : (
          <div id="ui-panel-en" role="tabpanel" aria-labelledby="ui-tab-en" className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Hero headline (EN)" htmlFor="hero-headline-en">
                <Input
                  id="hero-headline-en"
                  value={draft.heroHeadlineEn}
                  onChange={(e) => updateField('heroHeadlineEn', e.target.value)}
                />
              </FormField>
              <FormField label="Hero CTA label (EN)" htmlFor="hero-cta-en">
                <Input
                  id="hero-cta-en"
                  value={draft.heroCtaEn}
                  onChange={(e) => updateField('heroCtaEn', e.target.value)}
                />
              </FormField>
            </div>
            <FormField label="Hero subheadline (EN)" htmlFor="hero-sub-en">
              <Textarea
                id="hero-sub-en"
                rows={2}
                value={draft.heroSubheadlineEn}
                onChange={(e) => updateField('heroSubheadlineEn', e.target.value)}
              />
            </FormField>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Offer title (EN)" htmlFor="offer-name-en">
                <Input
                  id="offer-name-en"
                  value={draft.offerNameEn}
                  onChange={(e) => updateField('offerNameEn', e.target.value)}
                />
              </FormField>
              <FormField label="Office address (EN)" htmlFor="address-en">
                <Input
                  id="address-en"
                  value={draft.addressEn}
                  onChange={(e) => updateField('addressEn', e.target.value)}
                />
              </FormField>
            </div>
            <FormField label="Offer description (EN)" htmlFor="offer-desc-en">
              <Textarea
                id="offer-desc-en"
                rows={2}
                value={draft.offerDescriptionEn}
                onChange={(e) => updateField('offerDescriptionEn', e.target.value)}
              />
            </FormField>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Lead engineer name (EN)" htmlFor="author-name-en">
                <Input
                  id="author-name-en"
                  value={draft.authorNameEn}
                  onChange={(e) => updateField('authorNameEn', e.target.value)}
                />
              </FormField>
              <FormField label="Footer copyright (EN)" htmlFor="footer-en">
                <Input
                  id="footer-en"
                  value={draft.footerCopyrightEn}
                  onChange={(e) => updateField('footerCopyrightEn', e.target.value)}
                />
              </FormField>
            </div>
            <FormField label="About bio (EN)" htmlFor="author-bio-en">
              <Textarea
                id="author-bio-en"
                rows={2}
                value={draft.authorBioEn}
                onChange={(e) => updateField('authorBioEn', e.target.value)}
              />
            </FormField>
          </div>
        )}
      </section>

      {/* Reorderable pricing tiers */}
      <section className="rounded-xl border border-[#D4E0F5] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#0A1530]">Pricing tiers</h2>
            <p className="text-xs text-[#5B6B86] mt-0.5">
              Reorder rows to control display sequence on the pricing section.
            </p>
          </div>
          <Button type="button" size="sm" variant="secondary" onClick={addTier}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add pricing tier</span>
          </Button>
        </div>

        <div className="space-y-3">
          {draft.pricingTiers.map((tier, index) => (
            <div
              key={tier.id}
              data-testid={`tier-row-${index}`}
              className="rounded-xl border border-[#DCE6F7] bg-[#F9FBFF] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#3B4E6E] tabular-nums">
                  Tier #{index + 1}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`Move tier ${index + 1} up`}
                    disabled={index === 0}
                    onClick={() => updateField('pricingTiers', moveItem(draft.pricingTiers, index, -1))}
                  >
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`Move tier ${index + 1} down`}
                    disabled={index === draft.pricingTiers.length - 1}
                    onClick={() => updateField('pricingTiers', moveItem(draft.pricingTiers, index, 1))}
                  >
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`Remove tier ${index + 1}`}
                    onClick={() =>
                      updateField(
                        'pricingTiers',
                        draft.pricingTiers.filter((_, i) => i !== index)
                      )
                    }
                    className="text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <FormField label="Name (JA)">
                  <Input
                    value={tier.nameJa}
                    onChange={(e) => updateTier(index, { nameJa: e.target.value })}
                  />
                </FormField>
                <FormField label="Name (EN)">
                  <Input
                    value={tier.nameEn}
                    onChange={(e) => updateTier(index, { nameEn: e.target.value })}
                  />
                </FormField>
                <FormField label="Price label">
                  <Input
                    value={tier.price}
                    onChange={(e) => updateTier(index, { price: e.target.value })}
                  />
                </FormField>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormField label="Description (JA)">
                  <Input
                    value={tier.descriptionJa}
                    onChange={(e) => updateTier(index, { descriptionJa: e.target.value })}
                  />
                </FormField>
                <FormField label="Description (EN)">
                  <Input
                    value={tier.descriptionEn}
                    onChange={(e) => updateTier(index, { descriptionEn: e.target.value })}
                  />
                </FormField>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Reorderable case studies */}
      <section className="rounded-xl border border-[#D4E0F5] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#0A1530]">Case studies</h2>
            <p className="text-xs text-[#5B6B86] mt-0.5">
              Toggle publish status or change card ordering.
            </p>
          </div>
          <Button type="button" size="sm" variant="secondary" onClick={addCase}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add case study</span>
          </Button>
        </div>

        <div className="space-y-3">
          {draft.caseStudies.map((cs, index) => (
            <div
              key={cs.id}
              data-testid={`case-row-${index}`}
              className="rounded-xl border border-[#DCE6F7] bg-[#F9FBFF] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#3B4E6E] tabular-nums">
                  Case #{index + 1}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`Move case ${index + 1} up`}
                    disabled={index === 0}
                    onClick={() => updateField('caseStudies', moveItem(draft.caseStudies, index, -1))}
                  >
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`Move case ${index + 1} down`}
                    disabled={index === draft.caseStudies.length - 1}
                    onClick={() => updateField('caseStudies', moveItem(draft.caseStudies, index, 1))}
                  >
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`Remove case ${index + 1}`}
                    onClick={() =>
                      updateField(
                        'caseStudies',
                        draft.caseStudies.filter((_, i) => i !== index)
                      )
                    }
                    className="text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <FormField label="Title (JA)">
                  <Input
                    value={cs.titleJa}
                    onChange={(e) => updateCase(index, { titleJa: e.target.value })}
                  />
                </FormField>
                <FormField label="Title (EN)">
                  <Input
                    value={cs.titleEn}
                    onChange={(e) => updateCase(index, { titleEn: e.target.value })}
                  />
                </FormField>
                <FormField label="Status">
                  <Select
                    value={cs.status}
                    onChange={(e) =>
                      updateCase(index, { status: e.target.value as 'published' | 'draft' })
                    }
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </Select>
                </FormField>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormField label="Summary (JA)">
                  <Input
                    value={cs.summaryJa}
                    onChange={(e) => updateCase(index, { summaryJa: e.target.value })}
                  />
                </FormField>
                <FormField label="Summary (EN)">
                  <Input
                    value={cs.summaryEn}
                    onChange={(e) => updateCase(index, { summaryEn: e.target.value })}
                  />
                </FormField>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-end">
        <Button type="submit" variant="primary">
          <Save className="w-4 h-4" aria-hidden="true" />
          <span>Save site settings</span>
        </Button>
      </div>
    </form>
  );
}
