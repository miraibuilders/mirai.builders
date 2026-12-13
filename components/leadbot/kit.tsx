'use client';

import React, { useEffect, useId, useRef } from 'react';
import {
  AlertCircle,
  Clock,
  ExternalLink,
  Lock,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import {
  Badge,
  Banner,
  EmptyState as AdminEmptyState,
  FormField as AdminFormField,
  Modal as AdminModal,
  Skeleton as AdminSkeleton,
  type BadgeTone,
} from '@/components/admin/ui';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import { useLocale } from '@/components/providers/LocaleProvider';
import type { AdminRole } from '@/lib/admin/types';
import type {
  BilingualText,
  DecayClass,
  EvidenceKind,
  ProspectLane,
  ProspectTier,
} from '@/lib/leadbot/types';

export { DataTable } from '@/components/admin/ui';

export function I18nString({
  value,
  ja,
  en,
}: {
  value?: BilingualText;
  ja?: string;
  en?: string;
}) {
  const { locale } = useLocale();
  if (value) return <>{locale === 'ja' ? value.ja : value.en}</>;
  return <>{locale === 'ja' ? (ja ?? en ?? '') : (en ?? ja ?? '')}</>;
}

export function TierBadge({
  tier,
  provisional = false,
}: {
  tier: ProspectTier;
  provisional?: boolean;
}) {
  const tone: BadgeTone =
    tier === 'A'
      ? 'brand'
      : tier === 'B'
        ? 'info'
        : tier === 'C'
          ? 'neutral'
          : tier === 'D'
            ? 'warning'
            : 'danger';
  return (
    <Badge tone={tone} className="font-mono-code font-semibold">
      {tier}
      {provisional ? '?' : ''}
    </Badge>
  );
}

export function LaneIndicator({ lane }: { lane: ProspectLane }) {
  return (
    <Badge tone={lane === 'verify' ? 'warning' : 'neutral'} className="uppercase tracking-wider">
      {lane}
    </Badge>
  );
}

const STATUS_TONE: Record<string, BadgeTone> = {
  completed: 'success',
  active: 'success',
  verified: 'success',
  confirmed: 'success',
  sent: 'success',
  approved: 'success',
  closed: 'success',
  open: 'danger',
  failed: 'danger',
  rejected: 'danger',
  suppressed: 'danger',
  unreachable: 'danger',
  running: 'brand',
  queued: 'info',
  scheduled: 'info',
  in_review: 'info',
  in_progress: 'info',
  discovered: 'neutral',
  pending_review: 'warning',
  half_open: 'warning',
  paused: 'warning',
  snoozed: 'warning',
  unverified: 'warning',
  draft: 'neutral',
  no_site: 'neutral',
  merged: 'neutral',
};

export function StatusBadge({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const tone = STATUS_TONE[status] ?? 'neutral';
  return <Badge tone={tone}>{label ?? status.replaceAll('_', ' ')}</Badge>;
}

export function ConfidenceChip({ value }: { value: number }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  const tone: BadgeTone = pct >= 80 ? 'success' : pct >= 65 ? 'info' : 'warning';
  return (
    <Badge tone={tone} className="font-mono-code tabular-nums">
      <span>{pct}% conf</span>
    </Badge>
  );
}

export function DecayIndicator({
  decayClass,
  multiplier,
}: {
  decayClass: DecayClass;
  multiplier?: number;
}) {
  const tone: BadgeTone =
    decayClass === 'fresh' || decayClass === 'evergreen'
      ? 'success'
      : decayClass === 'aging'
        ? 'warning'
        : 'danger';
  return (
    <Badge tone={tone} className="font-mono-code text-[10px]">
      <Clock className="w-2.5 h-2.5" aria-hidden="true" />
      <span>
        {decayClass}
        {multiplier !== undefined && multiplier < 1 ? ` ×${multiplier.toFixed(1)}` : ''}
      </span>
    </Badge>
  );
}

export function ReasonChip({
  label,
  points,
  decayClass,
  onClick,
}: {
  label: BilingualText;
  points: number;
  decayClass?: DecayClass;
  onClick?: () => void;
}) {
  const { locale } = useLocale();
  const text = locale === 'ja' ? label.ja : label.en;
  const content = (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4E0F5] bg-[#F7FAFF] px-2.5 py-1 text-xs text-[#0A1530]">
      <Sparkles className="w-3 h-3 text-[#2A6BFF] shrink-0" aria-hidden="true" />
      <span className="truncate max-w-[220px]">{text}</span>
      <span className="font-mono-code font-semibold text-[#1F55D6]">+{points}</span>
      {decayClass && decayClass !== 'fresh' && decayClass !== 'evergreen' && (
        <span className="text-[10px] font-mono-code text-amber-700">({decayClass})</span>
      )}
    </span>
  );
  if (!onClick) return content;
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-left hover:border-[#2A6BFF] cursor-pointer rounded-lg"
    >
      {content}
    </button>
  );
}

export function EvidenceLink({
  kind,
  label,
  href,
  onInspect,
}: {
  kind: EvidenceKind;
  label: string;
  href?: string;
  onInspect?: () => void;
}) {
  const body = (
    <span className="inline-flex items-center gap-1 rounded-md border border-[#C9D8F5] bg-white px-2 py-0.5 text-[11px] font-medium text-[#1F55D6] hover:bg-[#F5F8FD]">
      <span className="font-mono-code uppercase text-[9px] text-[#5B6B86]">{kind}</span>
      <span className="truncate max-w-[160px]">{label}</span>
      <ExternalLink className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
    </span>
  );

  if (onInspect) {
    return (
      <button type="button" onClick={onInspect} className="cursor-pointer">
        {body}
      </button>
    );
  }
  if (href) {
    return (
      <a href={href} target="_blank" rel="noreferrer">
        {body}
      </a>
    );
  }
  return body;
}

export function FormField(props: React.ComponentProps<typeof AdminFormField>) {
  return <AdminFormField {...props} />;
}

export function Modal(props: React.ComponentProps<typeof AdminModal>) {
  return <AdminModal {...props} />;
}

export function EmptyState(props: React.ComponentProps<typeof AdminEmptyState>) {
  return <AdminEmptyState {...props} />;
}

export function Skeleton(props: React.ComponentProps<typeof AdminSkeleton>) {
  return <AdminSkeleton {...props} />;
}

export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const titleId = useId();
  const prevFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    prevFocus.current = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prevFocus.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="ui-dialog-layer no-print fixed inset-0 z-[105] flex justify-end">
      <div
        className="fixed inset-0 bg-[#030916]/55"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-10 w-full max-w-2xl h-full bg-white border-l border-[#C9D8F5] shadow-2xl flex flex-col"
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#E3ECFA]">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold text-[#0A1530] truncate">
              {title}
            </h2>
            {description && (
              <p className="text-xs text-[#5B6B86] mt-0.5 truncate">{description}</p>
            )}
          </div>
          <button
            type="button"
            aria-label="Close drawer"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#5B6B86] hover:text-[#0A1530] hover:bg-[#EEF3FB] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[#E3ECFA] bg-[#F8FAFE]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function RoleGuard({
  allowed,
  fallback,
  children,
}: {
  allowed: AdminRole[];
  fallback?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { user } = useAdminStore();
  const role: AdminRole = user?.role ?? 'viewer';
  if (allowed.includes(role)) {
    return <>{children}</>;
  }
  if (fallback !== undefined) {
    return <>{fallback}</>;
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-[#D4E0F5] bg-[#F5F8FD] px-2.5 py-1 text-xs text-[#5B6B86]">
      <Lock className="w-3 h-3" aria-hidden="true" />
      <span>Requires {allowed.join(' / ')}</span>
    </span>
  );
}

export function ApiErrorDisplay({
  title = 'Operation blocked',
  code,
  message,
  onRetry,
}: {
  title?: string;
  code?: string | number;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Banner tone="danger" title={code ? `${title} (${code})` : title}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{message}</span>
        </span>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Retry
          </button>
        )}
      </div>
    </Banner>
  );
}

export function LockedFieldPill() {
  return (
    <Badge tone="warning" className="text-[10px]">
      <ShieldAlert className="w-2.5 h-2.5" aria-hidden="true" />
      <span>Locked</span>
    </Badge>
  );
}
