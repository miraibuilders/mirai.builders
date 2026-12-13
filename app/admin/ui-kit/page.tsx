'use client';

import React, { useState } from 'react';
import { Bell, Info, Sparkles } from 'lucide-react';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import {
  Avatar,
  Badge,
  Banner,
  Button,
  FormField,
  Input,
  Modal,
  PageHeader,
  SectionHeader,
  Select,
  Skeleton,
  StatCard,
  Textarea,
  Tooltip,
} from '@/components/admin/ui';
import {
  ApiErrorDisplay,
  ConfidenceChip,
  DecayIndicator,
  Drawer,
  EvidenceLink,
  I18nString,
  LaneIndicator,
  ReasonChip,
  RoleGuard,
  StatusBadge,
  TierBadge,
} from '@/components/leadbot/kit';
import { TokenPicker } from '@/components/leadbot/CampaignWizard';

const SWATCHES = [
  { name: 'Abyss Sidebar', hex: '#040C1E', swatchClass: 'bg-[#040C1E]' },
  { name: 'Ink Primary', hex: '#0A1530', swatchClass: 'bg-[#0A1530]' },
  { name: 'Orbital Blue', hex: '#2A6BFF', swatchClass: 'bg-[#2A6BFF]' },
  { name: 'Dawn Crest', hex: '#5C93FF', swatchClass: 'bg-[#5C93FF]' },
  { name: 'Hairline', hex: '#C9D8F5', swatchClass: 'bg-[#C9D8F5]' },
  { name: 'Paper Day', hex: '#F5F8FD', swatchClass: 'bg-[#F5F8FD]' },
];

export default function UiKitPage() {
  const { pushToast } = useAdminStore();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="space-y-8">
      <PageHeader
        title="UI kit"
        description="Shared color tokens, form controls, feedback banners, overlays, and skeleton states powering the Mirai Lab operations console."
      />

      {/* Tokens */}
      <section className="rounded-xl border border-[#D4E0F5] bg-white p-5 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
        <SectionHeader title="Color tokens" description="Deep Night Navy chrome paired with Paper Day working surfaces." />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {SWATCHES.map((s) => (
            <div key={s.name} className="rounded-xl border border-[#D4E0F5] overflow-hidden">
              <div className={`h-16 ${s.swatchClass}`} />
              <div className="p-2.5 bg-white">
                <p className="text-xs font-semibold text-[#0A1530]">{s.name}</p>
                <p className="text-[11px] font-mono text-[#5B6B86]">{s.hex}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Buttons, Badges & Avatars */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-[#D4E0F5] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
          <SectionHeader title="Buttons" description="Consistent height, crisp borders, and active tactile states." />
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="primary">Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Destructive</Button>
            <Button variant="primary" loading>
              Saving
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#E9F0FA]">
            <Button size="sm" variant="primary">
              Small primary
            </Button>
            <Button size="sm" variant="secondary">
              Small secondary
            </Button>
            <Tooltip content="Press ⌘K anywhere in the console">
              <Button size="sm" variant="ghost">
                <Info className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hover for tooltip</span>
              </Button>
            </Tooltip>
          </div>
        </section>

        <section className="rounded-xl border border-[#D4E0F5] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
          <SectionHeader title="Badges & avatars" description="Semantic status tones without pill clutter." />
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">Neutral</Badge>
            <Badge tone="brand">Brand</Badge>
            <Badge tone="info">Info</Badge>
            <Badge tone="success">Published</Badge>
            <Badge tone="warning">Draft</Badge>
            <Badge tone="danger">Critical</Badge>
          </div>
          <div className="flex items-center gap-3 pt-2 border-t border-[#E9F0FA]">
            <Avatar name="Kenji Takahashi" size="sm" />
            <Avatar name="Elena Rostova" size="md" />
            <Avatar name="Marcus Vance" size="lg" />
          </div>
        </section>
      </div>

      {/* Form controls */}
      <section className="rounded-xl border border-[#D4E0F5] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
        <SectionHeader title="Form fields" description="Explicit labels, optional hints, and inline validation alerts." />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField label="Company name" htmlFor="kit-company" required help="Registered Japanese or English name.">
            <Input id="kit-company" placeholder="株式会社ミライラボ" />
          </FormField>
          <FormField label="Pipeline stage" htmlFor="kit-stage">
            <Select id="kit-stage" defaultValue="checking">
              <option value="new">New</option>
              <option value="checking">Checking</option>
              <option value="quoted">Quoted</option>
            </Select>
          </FormField>
          <FormField label="Website URL" htmlFor="kit-url" error="Include https:// prefix.">
            <Input id="kit-url" defaultValue="example.co.jp" aria-invalid="true" />
          </FormField>
        </div>
        <FormField label="Internal notes" htmlFor="kit-notes" optional>
          <Textarea id="kit-notes" rows={2} placeholder="Context for the assigned engineer..." />
        </FormField>
      </section>

      {/* Banners, Toasts, Modal & Skeletons */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-[#D4E0F5] bg-white p-5 space-y-3 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
          <SectionHeader title="Banners" />
          <Banner tone="info" title="Info">
            Passive scan checks TLS certificate expiry, SPF/DMARC records, and response headers.
          </Banner>
          <Banner tone="success" title="Qualified Invoice">
            Tax buckets follow Japan Qualified Invoice rounding rules (10% / 8% / 0%).
          </Banner>
          <Banner tone="warning" title="Preview mode">
            Changes persist locally in your browser via localStorage.
          </Banner>
          <Banner tone="danger" title="Restricted">
            Destructive actions require Admin privileges.
          </Banner>
        </section>

        <section className="rounded-xl border border-[#D4E0F5] bg-white p-5 space-y-5 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
          <div>
            <SectionHeader title="Interactive overlays & toasts" />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => pushToast('success', 'Saved cleanly')}>
                <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Success toast</span>
              </Button>
              <Button size="sm" variant="secondary" onClick={() => pushToast('info', 'Scan queued for review')}>
                Info toast
              </Button>
              <Button size="sm" variant="secondary" onClick={() => pushToast('error', 'Validation failed')}>
                Error toast
              </Button>
              <Button size="sm" variant="primary" onClick={() => setModalOpen(true)}>
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open modal</span>
              </Button>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[#E9F0FA]">
            <p className="text-xs font-semibold text-[#1B2B4B]">Skeleton loaders</p>
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-4/5" />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <StatCard label="Sample KPI" value="¥2.4M" accent="brand" />
            <StatCard label="Health grade" value="A · 94" accent="success" />
          </div>
        </section>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Confirm action"
        description="Modals support Escape dismissal, backdrop click, and focus restoration."
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setModalOpen(false);
                pushToast('success', 'Confirmed');
              }}
            >
              Confirm
            </Button>
          </>
        }
      >
        <p className="text-sm text-[#2B3D5E] leading-relaxed">
          Shared modal panels sit above a blurred midnight scrim and keep the global toast viewport clear for confirmation messages.
        </p>
      </Modal>

      <LeadBotKitShowcase />
    </div>
  );
}

function LeadBotKitShowcase() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <section className="rounded-xl border border-[#D4E0F5] bg-white p-5 space-y-5 shadow-[0_1px_2px_rgba(10,21,48,0.03)]">
      <SectionHeader
        title="Lead Bot UI Kit (Section K primitives)"
        description="Domain-specific tiers, confidence chips, provenance evidence links, decay indicators, role guards, merge token picker, and inspection drawers."
      />

      <div className="flex flex-wrap items-center gap-2.5">
        <TierBadge tier="A" />
        <TierBadge tier="A" provisional />
        <TierBadge tier="B" />
        <TierBadge tier="C" />
        <TierBadge tier="D" />
        <TierBadge tier="X" />
        <LaneIndicator lane="verify" />
        <LaneIndicator lane="normal" />
        <StatusBadge status="pending_review" />
        <StatusBadge status="completed" />
        <ConfidenceChip value={0.91} />
        <ConfidenceChip value={0.64} />
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#E9F0FA]">
        <ReasonChip
          label={{ ja: 'HSTS/CSPヘッダー未設定', en: 'Missing HSTS/CSP headers' }}
          points={25}
          decayClass="fresh"
        />
        <DecayIndicator decayClass="aging" multiplier={0.8} />
        <EvidenceLink kind="website_check" label="Passive TLS scan" href="https://mirailab.jp" />
        <Badge tone="brand">
          <I18nString ja="日英バイリンガル文字列" en="JA/EN I18nString" />
        </Badge>
      </div>

      <div className="pt-2 border-t border-[#E9F0FA] space-y-3">
        <TokenPicker onInsert={() => {}} />
        <ApiErrorDisplay code="403" message="Sample ApiErrorDisplay for blocked gate or role checks." />
        <div className="flex flex-wrap items-center gap-3">
          <RoleGuard allowed={['admin']}>
            <Badge tone="success">Admin-only control unlocked</Badge>
          </RoleGuard>
          <Button size="sm" variant="secondary" onClick={() => setDrawerOpen(true)}>
            Open Drawer primitive
          </Button>
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Lead Bot Inspection Drawer"
        description="Reusable slide-over drawer supporting Escape close and focus restoration."
      >
        <p className="text-sm text-[#2B3D5E]">
          Used by MessageDetailDrawer in /leadbot/sends for .eml headers, gate JSON, and event timelines.
        </p>
      </Drawer>
    </section>
  );
}
