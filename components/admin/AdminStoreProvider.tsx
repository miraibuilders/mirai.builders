'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import type {
  AdminRole,
  AdminUser,
  AdminWorkspaceState,
  CmsAuthor,
  CmsMediaItem,
  CmsPost,
  CompanyDocument,
  DncKind,
  Lead,
  LeadStage,
  SiteSettings,
} from '@/lib/admin/types';
import { createInitialAdminState } from '@/lib/admin/seed';
import { computeLeadTier, generateSlug, normalizeDncValue } from '@/lib/admin/math';
import { authClient } from '@/lib/auth-client';

const STATE_KEY = 'mirai_admin_state_v1';
const USER_KEY = 'mirai_admin_user_v1';

export type ToastTone = 'success' | 'error' | 'info';
export type LoginResult = 'ok' | 'two_factor_required' | 'error';

export interface ToastItem {
  id: string;
  tone: ToastTone;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface AdminStoreContextValue {
  hydrated: boolean;
  user: AdminUser | null;
  state: AdminWorkspaceState;
  login: (email: string, password: string) => Promise<LoginResult>;
  completeTwoFactor: (code: string) => Promise<boolean>;
  logout: () => Promise<void>;
  createLead: (input: Omit<Lead, 'id' | 'score' | 'tier' | 'scanStatus' | 'lastScannedAt' | 'scanSummary' | 'detailBrief' | 'activities'> & { score?: number }) => Lead;
  updateLead: (id: string, patch: Partial<Lead>) => void;
  deleteLead: (id: string) => void;
  moveLeadStage: (id: string, stage: LeadStage) => void;
  triggerLeadScan: (id: string, kind: 'quick_check' | 'detail_brief') => void;
  addLeadActivity: (id: string, note: string, nextStep?: string, nextDate?: string) => void;
  promoteContactRequest: (requestId: string) => Lead | null;
  createDocument: (doc: Omit<CompanyDocument, 'id'>) => CompanyDocument;
  updateDocumentStatus: (id: string, status: CompanyDocument['status']) => void;
  deleteDocument: (id: string) => void;
  createPost: (input: Pick<CmsPost, 'title' | 'slug' | 'bodyMd' | 'seoTitle' | 'seoDescription' | 'faqJsonLd'>) => CmsPost;
  updatePost: (id: string, patch: Partial<CmsPost>) => void;
  publishPost: (id: string) => void;
  deletePost: (id: string) => void;
  addAuthor: (input: Omit<CmsAuthor, 'id'>) => void;
  addMedia: (input: Omit<CmsMediaItem, 'id' | 'uploadedAt'>) => void;
  saveSiteSettings: (settings: SiteSettings) => void;
  addDncEntry: (kind: DncKind, rawValue: string, reason: string) => { ok: boolean; error?: string };
  removeDncEntry: (id: string) => void;
  resetDemoData: () => void;
  pushToast: (tone: ToastTone, message: string, action?: { label: string; onClick: () => void }) => void;
  dismissToast: (id: string) => void;
}

const AdminStoreContext = createContext<AdminStoreContextValue | null>(null);

function nowJstStamp(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} ${hh}:${mm} JST`;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function sessionToUser(raw: any): AdminUser | null {
  const u = raw?.user ?? raw;
  if (!u?.email) return null;
  const role = ((u.role as string) || 'viewer') as AdminRole;
  const safeRole: AdminRole = role === 'admin' || role === 'editor' || role === 'viewer' ? role : 'viewer';
  return {
    id: u.id || u.email,
    name: u.name || u.email,
    email: u.email,
    role: safeRole,
    title: safeRole === 'admin' ? 'Administrator' : safeRole === 'editor' ? 'Operator' : 'Viewer',
  };
}

export function AdminStoreProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [state, setState] = useState<AdminWorkspaceState>(() => createInitialAdminState());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastTimers = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const savedState = window.localStorage.getItem(STATE_KEY);
        if (savedState) {
          const parsed = JSON.parse(savedState) as AdminWorkspaceState;
          if (parsed && Array.isArray(parsed.leads) && Array.isArray(parsed.documents)) {
            setState(parsed);
          }
        }
      } catch {
        // ignore malformed local state
      }

      const pathname = window.location.pathname;
      const isWorkspace = pathname.startsWith('/admin') || pathname.startsWith('/leadbot') || pathname.startsWith('/dashboard') || pathname.startsWith('/login');
      if (isWorkspace) {
        try {
          const res = await authClient.getSession();
          const sessionUser = sessionToUser((res as any)?.data ?? res);
          if (!cancelled && sessionUser) {
            setUser(sessionUser);
            try {
              window.localStorage.setItem(USER_KEY, JSON.stringify(sessionUser));
            } catch {}
          }
        } catch {
          // no session — stay signed out
        }
      }

      if (!cancelled) setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota restrictions
    }
  }, [state, hydrated]);

  useEffect(() => {
    const timers = toastTimers.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimers.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (tone: ToastTone, message: string, action?: { label: string; onClick: () => void }) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [
        ...prev.slice(-3),
        { id, tone, message, actionLabel: action?.label, onAction: action?.onClick },
      ]);
      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
      toastTimers.current.set(id, timer);
    },
    [dismissToast]
  );

  const persistUser = useCallback((next: AdminUser | null) => {
    setUser(next);
    try {
      if (next) {
        window.localStorage.setItem(USER_KEY, JSON.stringify(next));
      } else {
        window.localStorage.removeItem(USER_KEY);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const persistSession = useCallback(async (): Promise<boolean> => {
    const session = await authClient.getSession();
    const sessionUser = sessionToUser((session as any)?.data ?? session);
    if (!sessionUser) return false;
    persistUser(sessionUser);
    return true;
  }, [persistUser]);

  const login = useCallback(
    async (email: string, password: string): Promise<LoginResult> => {
      try {
        const res = (await authClient.signIn.email({
          email: email.trim(),
          password,
        })) as any;
        if (res?.error) return 'error';
        if (res?.data?.twoFactorRedirect) return 'two_factor_required';
        return (await persistSession()) ? 'ok' : 'error';
      } catch {
        return 'error';
      }
    },
    [persistSession]
  );

  const completeTwoFactor = useCallback(
    async (code: string): Promise<boolean> => {
      try {
        const res = (await authClient.twoFactor.verifyTotp({ code: code.trim() })) as any;
        if (res?.error) return false;
        return persistSession();
      } catch {
        return false;
      }
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    try {
      await authClient.signOut();
    } catch {
      // ignore
    }
    persistUser(null);
  }, [persistUser]);

  const createLead: AdminStoreContextValue['createLead'] = useCallback(
    (input) => {
      const score = input.score ?? 72;
      const newLead: Lead = {
        ...input,
        id: `lead-${Date.now().toString(36)}`,
        score,
        tier: computeLeadTier(score),
        scanStatus: 'idle',
        lastScannedAt: null,
        scanSummary: 'No scan run yet.',
        detailBrief: `# Internal detail brief — ${input.company}\n\nReady for initial passive website scan.`,
        activities: [
          {
            id: `act-${Date.now().toString(36)}`,
            createdAt: nowJstStamp(),
            author: user?.name ?? 'Kenji Takahashi',
            note: 'Lead created in workspace.',
            nextStep: input.nextStep || undefined,
            nextDate: input.nextDate || undefined,
          },
        ],
      };
      setState((prev) => ({ ...prev, leads: [newLead, ...prev.leads] }));
      pushToast('success', 'Saved');
      return newLead;
    },
    [pushToast, user]
  );

  const updateLead = useCallback(
    (id: string, patch: Partial<Lead>) => {
      setState((prev) => ({
        ...prev,
        leads: prev.leads.map((lead) => {
          if (lead.id !== id) return lead;
          const nextScore = patch.score ?? lead.score;
          return { ...lead, ...patch, score: nextScore, tier: computeLeadTier(nextScore) };
        }),
      }));
      pushToast('success', 'Saved');
    },
    [pushToast]
  );

  const deleteLead = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        leads: prev.leads.filter((l) => l.id !== id),
      }));
      pushToast('info', 'Lead deleted');
    },
    [pushToast]
  );

  const moveLeadStage = useCallback(
    (id: string, stage: LeadStage) => {
      setState((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => (l.id === id ? { ...l, stage } : l)),
      }));
      pushToast('success', `Moved to ${stage}`);
    },
    [pushToast]
  );

  const triggerLeadScan = useCallback(
    (id: string, kind: 'quick_check' | 'detail_brief') => {
      const target = state.leads.find((l) => l.id === id);
      if (!target) return;
      if (!target.websiteUrl) {
        pushToast('error', 'Add a website URL before running a health check.');
        return;
      }
      const scanId = `scn-${Date.now().toString(36)}`;
      const stamp = nowJstStamp();
      const started = Date.now();
      setState((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => (l.id === id ? { ...l, scanStatus: 'queued' } : l)),
        scans: [{ id: scanId, leadId: id, company: target.company, kind, status: 'queued', createdAt: stamp, durationMs: 0 }, ...prev.scans],
      }));
      pushToast('info', kind === 'detail_brief' ? 'Running detailed health check...' : 'Running health check...');

      void (async () => {
        try {
          const res = await fetch('/api/admin/health-check', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: target.websiteUrl, locale: 'ja' }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data?.ok || !data?.report) {
            throw new Error(data?.error || `Scan failed (${res.status})`);
          }
          const report = data.report as any;
          const durationMs = Date.now() - started;
          const summary = `Grade ${report.overallGrade || '-'} · score ${report.summary?.score ?? '-'} / 100 · ${report.referenceId}`;
          const checks = Array.isArray(report.checks) ? report.checks : [];
          const failed = checks.filter((c: any) => c.status === 'fail').map((c: any) => c.label?.en || c.id);
          const warned = checks.filter((c: any) => c.status === 'warn').map((c: any) => c.label?.en || c.id);
          const detailBrief = [
            `# Internal health-check brief — ${target.company}`,
            '',
            `- Domain: ${report.domain || target.websiteUrl}`,
            `- URL: ${report.normalizedUrl || target.websiteUrl}`,
            `- Reference: ${report.referenceId}`,
            `- Overall: ${report.overallGrade || '-'} (${report.summary?.score ?? '-'}/100)`,
            `- Completed: ${nowJstStamp()}`,
            `- Report: ${report.reportUrl}`,
            '',
            '## Summary',
            report.summary?.ja || report.summary?.en || '',
            '',
            '## Needs attention',
            ...(failed.length ? failed.map((x: string) => `- FAIL: ${x}`) : ['- No failing checks']),
            ...(warned.length ? warned.map((x: string) => `- WARN: ${x}`) : []),
            '',
            '## Checks',
            ...checks.map((c: any) => `- [${String(c.status || '').toUpperCase()}] ${c.label?.ja || c.label?.en || c.id}: ${c.summary?.ja || c.summary?.en || ''}`),
            '',
            '## Lighthouse',
            report.lighthouse?.error
              ? `- Unavailable: ${report.lighthouse.error}`
              : `- Performance ${report.lighthouse?.performance ?? '-'} / Accessibility ${report.lighthouse?.accessibility ?? '-'} / Best Practices ${report.lighthouse?.bestPractices ?? '-'} / SEO ${report.lighthouse?.seo ?? '-'}${report.lighthouse?.lcp ? ` / LCP ${report.lighthouse.lcp}` : ''}${report.lighthouse?.tbt ? ` / TBT ${report.lighthouse.tbt}` : ''}${report.lighthouse?.cls ? ` / CLS ${report.lighthouse.cls}` : ''}`,
          ].join('\n');

          setState((prev) => ({
            ...prev,
            leads: prev.leads.map((l) =>
              l.id === id
                ? {
                    ...l,
                    scanStatus: 'completed',
                    lastScannedAt: nowJstStamp(),
                    scanSummary: summary,
                    detailBrief: kind === 'detail_brief' ? detailBrief : `${summary}\nReport: ${report.reportUrl}`,
                  }
                : l
            ),
            scans: prev.scans.map((s) => (s.id === scanId ? { ...s, status: 'completed', durationMs } : s)),
          }));
          pushToast('success', `Health check completed for ${target.company} (${report.overallGrade || '-'})`);
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Scan failed';
          setState((prev) => ({
            ...prev,
            leads: prev.leads.map((l) => (l.id === id ? { ...l, scanStatus: 'failed' } : l)),
            scans: prev.scans.map((s) => (s.id === scanId ? { ...s, status: 'failed', durationMs: Date.now() - started } : s)),
          }));
          pushToast('error', message);
        }
      })();
    },
    [pushToast, state.leads]
  );

  const addLeadActivity = useCallback(
    (id: string, note: string, nextStep?: string, nextDate?: string) => {
      const trimmed = note.trim();
      if (!trimmed) return;
      setState((prev) => ({
        ...prev,
        leads: prev.leads.map((l) => {
          if (l.id !== id) return l;
          return {
            ...l,
            nextStep: nextStep?.trim() ? nextStep.trim() : l.nextStep,
            nextDate: nextDate?.trim() ? nextDate.trim() : l.nextDate,
            activities: [
              {
                id: `act-${Date.now().toString(36)}`,
                createdAt: nowJstStamp(),
                author: user?.name ?? 'Kenji Takahashi',
                note: trimmed,
                nextStep: nextStep?.trim() || undefined,
                nextDate: nextDate?.trim() || undefined,
              },
              ...l.activities,
            ],
          };
        }),
      }));
      pushToast('success', 'Saved');
    },
    [pushToast, user]
  );

  const promoteContactRequest = useCallback(
    (requestId: string): Lead | null => {
      const req = state.contactRequests.find((r) => r.id === requestId);
      if (!req) return null;
      const newLead: Lead = {
        id: `lead-${Date.now().toString(36)}`,
        company: req.company,
        websiteUrl: req.email.includes('@') ? `https://${req.email.split('@')[1]}` : '',
        segment: 'professional_office',
        score: 78,
        tier: 'B',
        stage: 'new',
        pain: 'legacy_system',
        reachability: 'web_form',
        sizeProxy: '40',
        nextStep: 'Send engineer intro & schedule 30-min call',
        nextDate: todayIso(),
        contactName: req.name,
        contactEmail: req.email,
        contactPhone: req.phone,
        note: req.message,
        scanStatus: 'idle',
        lastScannedAt: null,
        scanSummary: 'No scan run yet.',
        detailBrief: `# Internal detail brief — ${req.company}\n\nPromoted from contact request on ${nowJstStamp()}.\n\n> ${req.message}`,
        activities: [
          {
            id: `act-${Date.now().toString(36)}`,
            createdAt: nowJstStamp(),
            author: user?.name ?? 'Kenji Takahashi',
            note: `Promoted contact inquiry from ${req.name}.`,
          },
        ],
      };
      setState((prev) => ({
        ...prev,
        leads: [newLead, ...prev.leads],
        contactRequests: prev.contactRequests.map((r) =>
          r.id === requestId ? { ...r, promotedLeadId: newLead.id } : r
        ),
      }));
      pushToast('success', `Promoted ${req.company} to CRM`);
      return newLead;
    },
    [pushToast, state.contactRequests, user]
  );

  const createDocument = useCallback(
    (doc: Omit<CompanyDocument, 'id'>): CompanyDocument => {
      const created: CompanyDocument = {
        ...doc,
        id: `doc-${Date.now().toString(36)}`,
      };
      setState((prev) => ({ ...prev, documents: [created, ...prev.documents] }));
      pushToast('success', 'Document created');
      return created;
    },
    [pushToast]
  );

  const updateDocumentStatus = useCallback(
    (id: string, status: CompanyDocument['status']) => {
      setState((prev) => ({
        ...prev,
        documents: prev.documents.map((d) => (d.id === id ? { ...d, status } : d)),
      }));
      pushToast('success', 'Saved');
    },
    [pushToast]
  );

  const deleteDocument = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        documents: prev.documents.filter((d) => d.id !== id),
      }));
      pushToast('info', 'Document removed');
    },
    [pushToast]
  );

  const createPost: AdminStoreContextValue['createPost'] = useCallback(
    (input) => {
      const created: CmsPost = {
        id: `post-${Date.now().toString(36)}`,
        title: input.title.trim(),
        slug: input.slug.trim() || generateSlug(input.title),
        status: 'draft',
        authorId: user?.id ?? 'usr-kenji',
        authorName: user?.name ?? 'Kenji Takahashi',
        updatedAt: todayIso(),
        bodyMd: input.bodyMd,
        seoTitle: input.seoTitle,
        seoDescription: input.seoDescription,
        faqJsonLd: input.faqJsonLd,
      };
      setState((prev) => ({ ...prev, posts: [created, ...prev.posts] }));
      pushToast('success', 'Draft created');
      return created;
    },
    [pushToast, user]
  );

  const updatePost = useCallback(
    (id: string, patch: Partial<CmsPost>) => {
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((p) =>
          p.id === id ? { ...p, ...patch, updatedAt: todayIso() } : p
        ),
      }));
      pushToast('success', 'Draft updated');
    },
    [pushToast]
  );

  const publishPost = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((p) =>
          p.id === id ? { ...p, status: 'published', updatedAt: todayIso() } : p
        ),
      }));
      pushToast('success', 'Post published');
    },
    [pushToast]
  );

  const deletePost = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        posts: prev.posts.filter((p) => p.id !== id),
      }));
      pushToast('info', 'Post deleted');
    },
    [pushToast]
  );

  const addAuthor = useCallback(
    (input: Omit<CmsAuthor, 'id'>) => {
      setState((prev) => ({
        ...prev,
        authors: [...prev.authors, { ...input, id: `auth-${Date.now().toString(36)}` }],
      }));
      pushToast('success', 'Saved');
    },
    [pushToast]
  );

  const addMedia = useCallback(
    (input: Omit<CmsMediaItem, 'id' | 'uploadedAt'>) => {
      setState((prev) => ({
        ...prev,
        media: [
          { ...input, id: `med-${Date.now().toString(36)}`, uploadedAt: todayIso() },
          ...prev.media,
        ],
      }));
      pushToast('success', 'File uploaded');
    },
    [pushToast]
  );

  const saveSiteSettings = useCallback(
    (siteSettings: SiteSettings) => {
      setState((prev) => ({ ...prev, siteSettings }));
      pushToast('success', 'Saved');
    },
    [pushToast]
  );

  const addDncEntry = useCallback(
    (kind: DncKind, rawValue: string, reason: string) => {
      const normalized = normalizeDncValue(kind, rawValue);
      if (!normalized) {
        return { ok: false, error: 'Enter a valid value.' };
      }
      if (state.dncEntries.some((e) => e.kind === kind && e.normalizedValue === normalized)) {
        return { ok: false, error: 'Entry already exists on the DNC list.' };
      }
      setState((prev) => ({
        ...prev,
        dncEntries: [
          {
            id: `dnc-${Date.now().toString(36)}`,
            kind,
            rawValue: rawValue.trim(),
            normalizedValue: normalized,
            reason: reason.trim() || 'Manual opt-out',
            addedAt: todayIso(),
          },
          ...prev.dncEntries,
        ],
      }));
      pushToast('success', 'DNC entry added');
      return { ok: true };
    },
    [pushToast, state.dncEntries]
  );

  const removeDncEntry = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        dncEntries: prev.dncEntries.filter((e) => e.id !== id),
      }));
      pushToast('info', 'DNC entry removed');
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    const fresh = createInitialAdminState();
    setState(fresh);
    pushToast('info', 'Demo workspace reset');
  }, [pushToast]);

  return (
    <AdminStoreContext.Provider
      value={{
        hydrated,
        user,
        state,
        login,
        completeTwoFactor,
        logout,
        createLead,
        updateLead,
        deleteLead,
        moveLeadStage,
        triggerLeadScan,
        addLeadActivity,
        promoteContactRequest,
        createDocument,
        updateDocumentStatus,
        deleteDocument,
        createPost,
        updatePost,
        publishPost,
        deletePost,
        addAuthor,
        addMedia,
        saveSiteSettings,
        addDncEntry,
        removeDncEntry,
        resetDemoData,
        pushToast,
        dismissToast,
      }}
    >
      {children}

      {/* Global Toast Viewport excluded from dialog inerting */}
      <div
        className="ui-toast-viewport no-print fixed bottom-5 right-5 z-[120] flex flex-col gap-2.5 w-[min(360px,calc(100vw-2rem))] pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const Icon =
            t.tone === 'success'
              ? CheckCircle2
              : t.tone === 'error'
                ? AlertCircle
                : Info;
          const iconColor =
            t.tone === 'success'
              ? 'text-emerald-600'
              : t.tone === 'error'
                ? 'text-rose-600'
                : 'text-[#2A6BFF]';
          return (
            <div
              key={t.id}
              data-testid={`toast-${t.tone}`}
              role={t.tone === 'error' ? 'alert' : 'status'}
              className="ui-toast pointer-events-auto flex items-center gap-3 rounded-xl bg-white px-4 py-3 text-sm text-[#0A1530]"
            >
              <Icon className={`w-4 h-4 shrink-0 ${iconColor}`} aria-hidden="true" />
              <span className="flex-1 font-medium">{t.message}</span>
              {t.actionLabel && t.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    t.onAction?.();
                    dismissToast(t.id);
                  }}
                  className="text-xs font-semibold text-[#1F55D6] hover:underline cursor-pointer"
                >
                  {t.actionLabel}
                </button>
              )}
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(t.id)}
                className="p-1 rounded-md text-[#5B6B86] hover:text-[#0A1530] hover:bg-[#F1F5FC] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </AdminStoreContext.Provider>
  );
}

export function useAdminStore() {
  const ctx = useContext(AdminStoreContext);
  if (!ctx) {
    throw new Error('useAdminStore must be used inside AdminStoreProvider');
  }
  return ctx;
}
