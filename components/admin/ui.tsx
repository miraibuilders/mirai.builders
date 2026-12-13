'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Info,
  Loader2,
  Search,
  X,
} from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md';

export function buttonClass(
  variant: ButtonVariant = 'secondary',
  size: ButtonSize = 'md',
  extra = ''
): string {
  const base =
    'ui-button inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap select-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
  const variants: Record<ButtonVariant, string> = {
    primary:
      'ui-button--primary bg-[#2A6BFF] hover:bg-[#1F55D6] text-white shadow-[0_1px_2px_rgba(3,9,22,0.16),0_6px_16px_-8px_rgba(42,107,255,0.72)]',
    secondary:
      'ui-button--secondary bg-white hover:bg-[#F5F8FD] text-[#0A1530] border border-[#C9D8F5] shadow-[0_1px_2px_rgba(10,21,48,0.04)]',
    ghost:
      'ui-button--ghost bg-transparent hover:bg-[#EAF1FC] text-[#334666] hover:text-[#0A1530]',
    destructive:
      'ui-button--destructive bg-rose-600 hover:bg-rose-700 text-white shadow-[0_1px_2px_rgba(10,21,48,0.12)]',
  };
  const sizes: Record<ButtonSize, string> = {
    sm: 'ui-button--sm h-8 px-3 text-xs',
    md: 'ui-button--md h-9 px-3.5 text-sm',
  };
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`.trim();
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      data-loading={loading ? 'true' : undefined}
      aria-busy={loading || undefined}
      className={buttonClass(variant, size, className)}
      {...rest}
    >
      {loading && <Loader2 className="ui-spinner w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
}: {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)}>
      {children}
    </Link>
  );
}

export type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

const BADGE_STYLES: Record<BadgeTone, string> = {
  neutral: 'bg-[#EEF3FB] text-[#3B4E6E] border-[#D5E1F5]',
  brand: 'bg-[#2A6BFF]/10 text-[#1F55D6] border-[#2A6BFF]/25',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  info: 'bg-sky-50 text-sky-700 border-sky-200',
};

export function Badge({
  tone = 'neutral',
  className = '',
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      data-tone={tone}
      className={`ui-badge inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${BADGE_STYLES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Avatar({
  name,
  size = 'md',
  className = '',
}: {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
  const dims =
    size === 'sm'
      ? 'w-7 h-7 text-[11px]'
      : size === 'lg'
        ? 'w-11 h-11 text-sm'
        : 'w-8 h-8 text-xs';
  return (
    <span
      role="img"
      aria-label={name}
      className={`ui-avatar inline-flex items-center justify-center rounded-full bg-gradient-to-br from-[#0D2A6B] to-[#2A6BFF] text-white font-semibold shrink-0 select-none ${dims} ${className}`}
    >
      {initials || 'ML'}
    </span>
  );
}

export function Input({
  className = '',
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`ui-input w-full h-9 rounded-lg border border-[#C9D8F5] bg-white px-3 text-sm text-[#0A1530] placeholder:text-[#8FA3C4] hover:border-[#8FB2F0] disabled:bg-[#F1F5FC] disabled:text-[#7A8BA8] transition-colors ${className}`}
      {...props}
    />
  );
}

export function Select({
  className = '',
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`ui-select w-full h-9 rounded-lg border border-[#C9D8F5] bg-white px-3 text-sm text-[#0A1530] hover:border-[#8FB2F0] disabled:bg-[#F1F5FC] disabled:text-[#7A8BA8] transition-colors ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({
  className = '',
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`ui-textarea w-full rounded-lg border border-[#C9D8F5] bg-white px-3 py-2 text-sm text-[#0A1530] placeholder:text-[#8FA3C4] hover:border-[#8FB2F0] disabled:bg-[#F1F5FC] disabled:text-[#7A8BA8] transition-colors leading-relaxed ${className}`}
      {...props}
    />
  );
}

export function FormField({
  label,
  htmlFor,
  required,
  optional,
  help,
  error,
  errorTestId,
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  optional?: boolean;
  help?: string;
  error?: string;
  errorTestId?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="ui-field space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={htmlFor}
          className="ui-field-label text-xs font-semibold text-[#1B2B4B]"
        >
          {label}
          {required && (
            <span className="ui-field-required ml-1 text-rose-600" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {optional && (
          <span className="ui-field-optional text-[11px] text-[#7A8BA8]">Optional</span>
        )}
      </div>
      {children}
      {help && !error && (
        <p className="ui-field-help text-[11px] text-[#5B6B86] leading-relaxed">{help}</p>
      )}
      {error && (
        <p
          data-testid={errorTestId}
          role="alert"
          className="ui-field-error text-xs text-rose-600 font-medium"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export function ErrorSummary({
  errors,
}: {
  errors: { field: string; message: string }[];
}) {
  if (errors.length === 0) return null;
  return (
    <div
      data-testid="error-summary"
      role="alert"
      className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm text-rose-800 space-y-1.5"
    >
      <div className="flex items-center gap-2 font-semibold">
        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Please resolve the following fields ({errors.length})</span>
      </div>
      <ul className="list-disc pl-5 text-xs space-y-0.5">
        {errors.map((err) => (
          <li key={err.field}>{err.message}</li>
        ))}
      </ul>
    </div>
  );
}

export function Banner({
  tone = 'info',
  title,
  children,
  onDismiss,
  className = '',
}: {
  tone?: 'info' | 'success' | 'warning' | 'danger';
  title?: string;
  children: React.ReactNode;
  onDismiss?: () => void;
  className?: string;
}) {
  const styles = {
    info: 'bg-sky-50 border-sky-200 text-sky-900',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    warning: 'bg-amber-50 border-amber-200 text-amber-900',
    danger: 'bg-rose-50 border-rose-200 text-rose-900',
  };
  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? AlertTriangle
        : tone === 'danger'
          ? AlertCircle
          : Info;
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${styles[tone]} ${className}`}
    >
      <Icon className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        {title && <p className="font-semibold text-xs uppercase tracking-wide mb-0.5">{title}</p>}
        <div className="text-xs sm:text-sm leading-relaxed">{children}</div>
      </div>
      {onDismiss && (
        <button
          type="button"
          aria-label="Dismiss message"
          onClick={onDismiss}
          className="p-1 rounded-md opacity-70 hover:opacity-100 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="ui-empty-state flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-[#C9D8F5] bg-white/75 px-6 py-12">
      <div className="ui-empty-state-icon w-11 h-11 rounded-xl bg-[#EAF1FC] text-[#2A6BFF] flex items-center justify-center mb-3.5">
        <Inbox className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold text-[#0A1530]">{title}</h3>
      <p className="mt-1 text-xs sm:text-sm text-[#5B6B86] max-w-sm">{description}</p>
      {action && <div className="ui-empty-state-actions mt-4 flex items-center gap-2">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = 'h-4 w-full' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`ui-skeleton animate-pulse rounded-md bg-[#E1EAFB] ${className}`}
    />
  );
}

export function SkeletonTable({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="rounded-xl border border-[#C9D8F5] bg-white overflow-hidden"
    >
      <span className="ui-sr-only">Loading</span>
      <div className="bg-[#F5F8FD] border-b border-[#C9D8F5] px-4 py-3 grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-3 w-20" />
        ))}
      </div>
      <div className="divide-y divide-[#E7EEF9]">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="px-4 py-3.5 grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: cols }).map((__, c) => (
              <Skeleton key={c} className="h-3.5 w-4/5" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Tooltip({
  content,
  children,
}: {
  content: string;
  children: React.ReactElement<{ 'aria-describedby'?: string }>;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <span
      className="ui-tooltip-wrap relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {React.cloneElement(children, { 'aria-describedby': open ? id : undefined })}
      {open && (
        <span
          id={id}
          role="tooltip"
          className="ui-tooltip-bubble pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 whitespace-nowrap rounded-lg bg-[#030916] px-2.5 py-1 text-[11px] font-medium text-white shadow-lg"
        >
          {content}
        </span>
      )}
    </span>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  meta,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}) {
  return (
    <div className="ui-page-header flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#D7E3F7]">
      <div className="min-w-0 space-y-1">
        {meta}
        <h1 className="font-display text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-[#0A1530] truncate">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-[#5B6B86] leading-relaxed max-w-2xl">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="ui-section-header flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3.5">
      <div>
        <h2 className="text-sm font-semibold text-[#0A1530] tracking-tight">{title}</h2>
        {description && <p className="text-xs text-[#5B6B86] mt-0.5">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  accent = 'default',
  href,
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: 'default' | 'brand' | 'warning' | 'success';
  href?: string;
}) {
  const bar =
    accent === 'brand'
      ? 'bg-[#2A6BFF]'
      : accent === 'warning'
        ? 'bg-amber-500'
        : accent === 'success'
          ? 'bg-emerald-500'
          : 'bg-[#C9D8F5]';
  const body = (
    <div className="relative overflow-hidden rounded-xl border border-[#D4E0F5] bg-white px-4 py-4 shadow-[0_1px_2px_rgba(10,21,48,0.03)] hover:border-[#94B5F2] transition-colors h-full">
      <span className={`absolute inset-x-0 top-0 h-[2px] ${bar}`} aria-hidden="true" />
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5B6B86]">
        {label}
      </p>
      <p className="mt-1.5 font-display text-2xl font-semibold text-[#0A1530] tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-[#5B6B86]">{hint}</p>}
    </div>
  );
  return href ? (
    <Link href={href} className="block focus-visible:outline-[#2A6BFF] rounded-xl">
      {body}
    </Link>
  ) : (
    body
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidth = 'max-w-lg',
  variant,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
  variant?: string;
}) {
  const titleId = useId();
  const descId = useId();
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prevFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      data-variant={variant}
      className="ui-dialog-layer fixed inset-0 z-[100] flex items-center justify-center p-4"
    >
      <div
        className="ui-dialog-backdrop fixed inset-0 bg-[#030916]/55"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        className={`ui-dialog-panel relative z-10 w-full ${maxWidth} max-h-[90vh] flex flex-col bg-white border border-[#C9D8F5] overflow-hidden`}
      >
        <div className="no-print flex items-start justify-between gap-4 px-5 py-4 border-b border-[#E3ECFA]">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-[#0A1530]">
              {title}
            </h2>
            {description && (
              <p id={descId} className="text-xs text-[#5B6B86] mt-0.5">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#5B6B86] hover:text-[#0A1530] hover:bg-[#EEF3FB] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-auto p-5">{children}</div>
        {footer && (
          <div className="no-print flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[#E3ECFA] bg-[#F8FAFE]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export interface DataTableColumn<T> {
  key: string;
  header: string;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  className?: string;
}

export function DataTable<T extends { id: string }>({
  caption,
  rows,
  columns,
  searchLabel,
  searchPlaceholder = 'Search...',
  searchMatch,
  tableClassName = '',
  rowAttrName,
  emptyTitle = 'Nothing here yet',
  emptyDescription = 'Try adjusting your search or filters.',
  emptyAction,
  toolbarExtra,
  selectable = false,
  bulkActions,
  defaultSortKey,
  defaultSortDir = 'asc',
}: {
  caption: string;
  rows: T[];
  columns: DataTableColumn<T>[];
  searchLabel: string;
  searchPlaceholder?: string;
  searchMatch: (row: T, q: string) => boolean;
  tableClassName?: string;
  rowAttrName?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  toolbarExtra?: React.ReactNode;
  selectable?: boolean;
  bulkActions?: { label: string; tone?: 'default' | 'danger'; onRun: (ids: string[]) => void }[];
  defaultSortKey?: string;
  defaultSortDir?: 'asc' | 'desc';
}) {
  const [query, setQuery] = useState('');
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const [sortKey, setSortKey] = useState<string | null>(defaultSortKey ?? null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(defaultSortDir);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? rows.filter((r) => searchMatch(r, q)) : rows;
    if (!sortKey) return list;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return list;
    return [...list].sort((a, b) => {
      const av = col.sortValue!(a);
      const bv = col.sortValue!(b);
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv), 'ja');
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [rows, query, searchMatch, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const paged = filtered.slice(startIdx, startIdx + pageSize);

  const toggleSort = (key: string) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir('asc');
    } else if (sortDir === 'asc') {
      setSortDir('desc');
    } else {
      setSortKey(null);
    }
  };

  const allOnPageSelected =
    paged.length > 0 && paged.every((r) => selected.has(r.id));

  const toggleAll = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        paged.forEach((r) => next.delete(r.id));
      } else {
        paged.forEach((r) => next.add(r.id));
      }
      return next;
    });
  };

  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const rangeText =
    filtered.length === 0
      ? '0 of 0'
      : `${startIdx + 1}–${Math.min(startIdx + pageSize, filtered.length)} of ${filtered.length}`;

  return (
    <div className="ui-table-component space-y-3" data-density={density}>
      <div className="ui-table-toolbar flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#7A8BA8]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label={searchLabel}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={searchPlaceholder}
              className="ui-input w-full h-9 rounded-lg border border-[#C9D8F5] bg-white pl-8.5 pr-3 text-sm text-[#0A1530] placeholder:text-[#8FA3C4]"
            />
          </div>
          {toolbarExtra}
        </div>

        <div
          role="group"
          aria-label="Table density"
          className="inline-flex items-center rounded-lg border border-[#C9D8F5] bg-white p-0.5 shrink-0 self-start sm:self-auto"
        >
          {(['comfortable', 'compact'] as const).map((mode) => {
            const active = density === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                onClick={() => setDensity(mode)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0A1530] text-white'
                    : 'text-[#5B6B86] hover:text-[#0A1530]'
                }`}
              >
                {mode === 'compact' ? 'Compact' : 'Comfortable'}
              </button>
            );
          })}
        </div>
      </div>

      {selectable && selected.size > 0 && bulkActions && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#2A6BFF]/30 bg-[#2A6BFF]/[0.06] px-4 py-2 text-xs">
          <span className="font-semibold text-[#0A1530] tabular-nums">
            {selected.size} selected
          </span>
          <div className="flex items-center gap-2">
            {bulkActions.map((act) => (
              <Button
                key={act.label}
                size="sm"
                variant={act.tone === 'danger' ? 'destructive' : 'secondary'}
                onClick={() => {
                  act.onRun(Array.from(selected));
                  setSelected(new Set());
                }}
              >
                {act.label}
              </Button>
            ))}
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              className="text-[#5B6B86] hover:text-[#0A1530] px-1.5 cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
      ) : (
        <>
          <div className="ui-table-viewport border border-[#D4E0F5] bg-white shadow-[0_1px_2px_rgba(10,21,48,0.03)] max-h-[68vh]">
            <table className={`ui-table w-full border-collapse text-left text-sm ${tableClassName}`}>
              <caption className="ui-sr-only">{caption}</caption>
              <thead>
                <tr className="border-b border-[#D4E0F5]">
                  {selectable && (
                    <th className="w-10 bg-[#F5F8FD] px-3.5 py-3">
                      <input
                        type="checkbox"
                        className="ui-table-select rounded border-[#9BB6EC]"
                        aria-label="Select all rows"
                        checked={allOnPageSelected}
                        onChange={toggleAll}
                      />
                    </th>
                  )}
                  {columns.map((col) => {
                    const isSorted = sortKey === col.key;
                    const ariaSort = isSorted
                      ? sortDir === 'asc'
                        ? 'ascending'
                        : 'descending'
                      : 'none';
                    return (
                      <th
                        key={col.key}
                        aria-sort={col.sortValue ? ariaSort : undefined}
                        className={`bg-[#F5F8FD] px-3.5 py-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4C5E7D] whitespace-nowrap ${col.className ?? ''}`}
                      >
                        {col.sortValue ? (
                          <button
                            type="button"
                            onClick={() => toggleSort(col.key)}
                            className="inline-flex items-center gap-1 hover:text-[#0A1530] cursor-pointer"
                          >
                            <span>{col.header}</span>
                            {isSorted ? (
                              sortDir === 'asc' ? (
                                <ArrowUp className="w-3 h-3 text-[#2A6BFF]" aria-hidden="true" />
                              ) : (
                                <ArrowDown className="w-3 h-3 text-[#2A6BFF]" aria-hidden="true" />
                              )
                            ) : (
                              <ArrowUpDown className="w-3 h-3 opacity-40" aria-hidden="true" />
                            )}
                          </button>
                        ) : (
                          col.header
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9F0FA]">
                {paged.map((row) => {
                  const dataAttr = rowAttrName ? { [rowAttrName]: row.id } : {};
                  return (
                    <tr
                      key={row.id}
                      {...dataAttr}
                      className="hover:bg-[#F7FAFF] transition-colors"
                    >
                      {selectable && (
                        <td className="px-3.5 py-3">
                          <input
                            type="checkbox"
                            className="ui-table-select rounded border-[#9BB6EC]"
                            aria-label={`Select row ${row.id}`}
                            checked={selected.has(row.id)}
                            onChange={() => toggleOne(row.id)}
                          />
                        </td>
                      )}
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          className={`px-3.5 py-3 align-middle text-[#0A1530] ${col.className ?? ''}`}
                        >
                          {col.render(row)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#5B6B86] pt-0.5">
            <div className="flex items-center gap-2">
              <label htmlFor="rows-per-page">Rows per page</label>
              <select
                id="rows-per-page"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="h-7 rounded-md border border-[#C9D8F5] bg-white px-2 text-xs text-[#0A1530]"
              >
                {[10, 25, 50].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <span className="tabular-nums ml-1">{rangeText}</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="tabular-nums">
                Page {safePage} of {totalPages}
              </span>
              <Button
                size="sm"
                variant="secondary"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Previous</span>
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
