'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Ban,
  Bot,
  ChevronRight,
  Compass,
  Component,
  FilePlus2,
  FileText,
  Globe,
  Inbox,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  PenSquare,
  Radar,
  RotateCcw,
  Search,
  Send,
  Sliders,
  UserPlus,
  Users,
  X,
  ExternalLink,
} from 'lucide-react';
import { HorizonSymbol } from '@/components/brand/HorizonMark';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import { Avatar, Badge, Button, Skeleton, SkeletonTable } from '@/components/admin/ui';
import {
  buildBreadcrumbs,
  canAccessCms,
  canEnqueueScan,
  getVisibleNavItems,
  isNavActive,
  NAV_GROUP_ORDER,
  type NavItem,
} from '@/lib/admin/navigation';
import type { AdminRole } from '@/lib/admin/types';

function NavIcon({ name, className = 'w-4 h-4' }: { name: NavItem['icon']; className?: string }) {
  switch (name) {
    case 'dashboard':
      return <LayoutDashboard className={className} aria-hidden="true" />;
    case 'leads':
      return <Users className={className} aria-hidden="true" />;
    case 'inbox':
      return <Inbox className={className} aria-hidden="true" />;
    case 'documents':
      return <FileText className={className} aria-hidden="true" />;
    case 'mail':
      return <Mail className={className} aria-hidden="true" />;
    case 'cms':
      return <PenSquare className={className} aria-hidden="true" />;
    case 'site':
      return <Globe className={className} aria-hidden="true" />;
    case 'review':
      return <ListChecks className={className} aria-hidden="true" />;
    case 'sources':
      return <Radar className={className} aria-hidden="true" />;
    case 'dnc':
      return <Ban className={className} aria-hidden="true" />;
    case 'kit':
      return <Component className={className} aria-hidden="true" />;
    case 'bot':
      return <Bot className={className} aria-hidden="true" />;
    case 'discovery':
      return <Compass className={className} aria-hidden="true" />;
    case 'campaigns':
      return <Megaphone className={className} aria-hidden="true" />;
    case 'sends':
      return <Send className={className} aria-hidden="true" />;
    case 'settings':
      return <Sliders className={className} aria-hidden="true" />;
  }
}

interface CommandEntry {
  id: string;
  group: string;
  label: string;
  hint?: string;
  run: () => void;
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { hydrated, user, state, logout, switchRole, resetDemoData } = useAdminStore();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const accountRef = useRef<HTMLDivElement>(null);
  const paletteInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (hydrated && !user) {
      const safeNext = encodeURIComponent(pathname || '/dashboard');
      router.replace(`/login?next=${safeNext}`);
    }
  }, [hydrated, user, pathname, router]);

  // Capture Cmd/Ctrl+K before the public marketing command palette sees it
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setDrawerOpen(false);
        setAccountOpen(false);
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
        setDrawerOpen(false);
        setAccountOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  useEffect(() => {
    if (!accountOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [accountOpen]);

  useEffect(() => {
    if (paletteOpen) {
      const t = window.setTimeout(() => {
        paletteInputRef.current?.focus();
      }, 20);
      return () => window.clearTimeout(t);
    }
  }, [paletteOpen]);

  const role: AdminRole = user?.role ?? 'admin';
  const visibleItems = useMemo(() => getVisibleNavItems(role), [role]);
  const breadcrumbs = useMemo(() => buildBreadcrumbs(pathname), [pathname]);

  const unpromotedCount = useMemo(
    () => state.contactRequests.filter((r) => !r.promotedLeadId).length,
    [state.contactRequests]
  );

  const groupedNav = useMemo(() => {
    return NAV_GROUP_ORDER.map((group) => ({
      group,
      items: visibleItems.filter((item) => item.group === group),
    })).filter((g) => g.items.length > 0);
  }, [visibleItems]);

  const quickBottomItems = useMemo(() => {
    const targets = ['/dashboard', '/leads', '/documents', '/templates', '/cms'];
    return visibleItems.filter((item) => targets.includes(item.href)).slice(0, 5);
  }, [visibleItems]);

  const commands = useMemo<CommandEntry[]>(() => {
    const go = (href: string) => {
      setPaletteOpen(false);
      router.push(href);
    };
    const navCommands: CommandEntry[] = visibleItems.map((item) => ({
      id: `nav-${item.href}`,
      group: item.group,
      label: item.label,
      hint: item.href,
      run: () => go(item.href),
    }));
    const actions: CommandEntry[] = [];
    if (canEnqueueScan(role)) {
      actions.push({
        id: 'act-new-lead',
        group: 'Actions',
        label: 'Create lead',
        hint: '/leads/new',
        run: () => go('/leads/new'),
      });
    }
    actions.push({
      id: 'act-new-doc',
      group: 'Actions',
      label: 'Create document',
      hint: 'PDF · Invoice / Estimate / Report / Receipt',
      run: () => go('/documents/new'),
    });
    if (canAccessCms(role) && role !== 'viewer') {
      actions.push({
        id: 'act-new-post',
        group: 'Actions',
        label: 'Create post',
        hint: '/cms/posts/new',
        run: () => go('/cms/posts/new'),
      });
    }
    actions.push({
      id: 'act-public',
      group: 'Actions',
      label: 'View public site',
      hint: '/',
      run: () => go('/'),
    });
    actions.push({
      id: 'act-signout',
      group: 'Actions',
      label: 'Sign out',
      run: () => {
        setPaletteOpen(false);
        void logout().then(() => router.push('/login'));
      },
    });
    return [...actions, ...navCommands];
  }, [visibleItems, role, router, logout]);

  const filteredCommands = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q) ||
        (c.hint && c.hint.toLowerCase().includes(q))
    );
  }, [commands, paletteQuery]);

  if (!hydrated || !user) {
    return (
      <div
        aria-busy="true"
        aria-live="polite"
        className="ui-route-state min-h-screen bg-[#F5F8FD] text-[#0A1530] flex items-center justify-center p-6"
      >
        <div className="w-full max-w-2xl space-y-4">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72" />
          <SkeletonTable rows={4} cols={4} />
        </div>
      </div>
    );
  }

  const openDrawer = () => {
    setPaletteOpen(false);
    setAccountOpen(false);
    setDrawerOpen(true);
  };

  const openPalette = () => {
    setDrawerOpen(false);
    setAccountOpen(false);
    setPaletteQuery('');
    setActiveIndex(0);
    setPaletteOpen(true);
  };

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex flex-col h-full bg-[#040C1E] text-[#E6EEF9]">
      {/* Brand Block */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-white/[0.08] shrink-0">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="inline-flex items-center gap-2.5 min-w-0"
        >
          <HorizonSymbol className="w-6 h-3.5 shrink-0" />
          <div className="min-w-0 leading-tight">
            <span className="block font-display text-[13px] font-semibold tracking-[0.14em] uppercase text-white">
              MIRAI Lab
            </span>
            <span className="block text-[10px] font-medium tracking-[0.12em] uppercase text-[#7FA6FF]">
              Internal
            </span>
          </div>
        </Link>
        {onNavigate && (
          <button
            type="button"
            aria-label="Close"
            onClick={onNavigate}
            className="p-1.5 rounded-lg text-[#9AB0D1] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groupedNav.map((section) => (
          <div key={section.group} className="ui-sidebar-group space-y-1">
            <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E84A8]">
              {section.group}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = isNavActive(pathname, item.href);
                const badgeCount =
                  item.href === '/contact-requests' && unpromotedCount > 0
                    ? unpromotedCount
                    : null;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      onClick={onNavigate}
                      className={`group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                        active
                          ? 'bg-[#2A6BFF]/18 text-white'
                          : 'text-[#A5B7D4] hover:text-white hover:bg-white/[0.06]'
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r bg-[#269AD9]"
                        />
                      )}
                      <NavIcon
                        name={item.icon}
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-[#7FA6FF]' : 'text-[#6E84A8] group-hover:text-[#A5B7D4]'
                        }`}
                      />
                      <span className="flex-1 truncate">{item.label}</span>
                      {badgeCount !== null && (
                        <span className="font-mono-code text-[10px] font-semibold rounded-md bg-[#2A6BFF] text-white px-1.5 py-0.5 tabular-nums">
                          {badgeCount}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom Quick Return to Public Site */}
      <div className="p-3 border-t border-white/[0.08] space-y-1.5 shrink-0">
        <Link
          href="/documents/new"
          onClick={onNavigate}
          className="flex items-center justify-center gap-2 w-full h-9 rounded-lg bg-[#2A6BFF] hover:bg-[#1F55D6] text-white text-xs font-semibold transition-colors"
        >
          <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New PDF Document</span>
        </Link>
        <Link
          href="/"
          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs text-[#8FA3C4] hover:text-white hover:bg-white/[0.06] transition-colors"
        >
          <span>Public marketing site</span>
          <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="ui-app-shell min-h-screen bg-[#F5F8FD] text-[#0A1530] lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      {/* Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[150] focus:rounded-lg focus:bg-[#2A6BFF] focus:px-3.5 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar — hidden consistently below lg (1024px) */}
      <aside
        aria-label="Sidebar"
        className="ui-sidebar no-print hidden lg:block sticky top-0 h-screen border-r border-[#0D2148]"
      >
        {renderSidebarContent()}
      </aside>

      {/* Workspace Column */}
      <div className="min-w-0 flex flex-col min-h-screen">
        {/* Topbar */}
        <header className="no-print sticky top-0 z-40 h-14 bg-white/92 backdrop-blur-md border-b border-[#D7E3F7] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={openDrawer}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#C9D8F5] text-[#0A1530] hover:bg-[#F1F5FC] cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>

            <nav aria-label="Breadcrumb" className="min-w-0">
              <ol className="flex items-center gap-1 text-xs sm:text-sm min-w-0">
                {breadcrumbs.map((crumb, idx) => (
                  <li key={`${crumb.label}-${idx}`} className="flex items-center gap-1 min-w-0">
                    {idx > 0 && (
                      <ChevronRight
                        className="w-3.5 h-3.5 text-[#9AB0D1] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    {crumb.href ? (
                      <Link
                        href={crumb.href}
                        className="text-[#5B6B86] hover:text-[#0A1530] truncate transition-colors"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        aria-current="page"
                        className="font-semibold text-[#0A1530] truncate"
                      >
                        {crumb.label}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Open command palette"
              onClick={openPalette}
              className="inline-flex items-center gap-2.5 h-9 px-3 rounded-lg border border-[#C9D8F5] bg-[#F7FAFF] hover:bg-[#EEF4FD] text-xs text-[#4C5E7D] transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[#5B6B86]" aria-hidden="true" />
              <span className="hidden sm:inline">Search workspace...</span>
              <kbd className="hidden md:inline-flex items-center rounded border border-[#C9D8F5] bg-white px-1.5 py-0.5 font-mono-code text-[10px] text-[#5B6B86]">
                ⌘K
              </kbd>
            </button>

            {/* Account Popover */}
            <div ref={accountRef} className="relative">
              <button
                type="button"
                aria-label={`Account: ${user.name}, ${user.role}`}
                aria-expanded={accountOpen}
                onClick={() => setAccountOpen((o) => !o)}
                className="inline-flex items-center gap-2 h-9 pl-1.5 pr-2.5 rounded-lg border border-transparent hover:border-[#C9D8F5] hover:bg-[#F5F8FD] transition-colors cursor-pointer"
              >
                <Avatar name={user.name} size="sm" />
                <span className="hidden md:flex flex-col items-start leading-tight">
                  <span className="text-xs font-semibold text-[#0A1530]">{user.name}</span>
                  <span className="text-[10px] text-[#5B6B86] capitalize">{user.role}</span>
                </span>
              </button>

              {accountOpen && (
                <div
                  role="dialog"
                  aria-label="Account menu"
                  className="absolute right-0 mt-2 w-64 rounded-xl border border-[#C9D8F5] bg-white shadow-[0_20px_48px_-16px_rgba(3,9,22,0.28)] overflow-hidden z-50"
                >
                  <div className="p-3.5 border-b border-[#E5EEFB] flex items-center gap-3">
                    <Avatar name={user.name} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#0A1530] truncate">{user.name}</p>
                      <p className="text-[11px] text-[#5B6B86] truncate">{user.email}</p>
                      <div className="mt-1">
                        <Badge tone={user.role === 'admin' ? 'brand' : 'info'}>
                          {user.role}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {/* Role Preview Switcher */}
                  <div className="p-3 border-b border-[#E5EEFB] space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5B6B86]">
                      Preview role
                    </p>
                    <div className="grid grid-cols-3 gap-1">
                      {(['admin', 'editor', 'viewer'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => switchRole(r)}
                          className={`py-1 rounded-md text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                            user.role === r
                              ? 'bg-[#0A1530] text-white'
                              : 'bg-[#F1F5FC] text-[#4C5E7D] hover:text-[#0A1530]'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-1.5 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        resetDemoData();
                      }}
                      className="flex items-center gap-2 w-full rounded-lg px-2.5 py-2 text-xs font-medium text-[#3B4E6E] hover:bg-[#F1F5FC] hover:text-[#0A1530] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reset demo data</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        void logout().then(() => router.push('/login'));
                      }}
                      className="flex items-center gap-2 w-full rounded-lg px-2.5 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Exactly One Main Landmark */}
        <main
          id="main-content"
          className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Quick Navigation — aligned strictly with <lg sidebar breakpoint */}
      <nav
        aria-label="Quick navigation"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[#D7E3F7] grid"
        style={{ gridTemplateColumns: `repeat(${quickBottomItems.length}, minmax(0, 1fr))` }}
      >
        {quickBottomItems.map((item) => {
          const active = isNavActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium ${
                active ? 'text-[#2A6BFF]' : 'text-[#5B6B86]'
              }`}
            >
              <NavIcon name={item.icon} className="w-4 h-4" />
              <span className="truncate max-w-[68px]">
                {item.label === 'Email templates' ? 'Emails' : item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile Navigation Drawer */}
      {drawerOpen && (
        <div className="ui-dialog-layer no-print fixed inset-0 z-[100] lg:hidden flex">
          <div
            className="ui-dialog-backdrop fixed inset-0 bg-[#030916]/60"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="relative z-10 w-72 max-w-[84vw] h-full shadow-2xl overflow-hidden"
          >
            {renderSidebarContent(() => setDrawerOpen(false))}
          </div>
        </div>
      )}

      {/* Command Palette */}
      {paletteOpen && (
        <div
          data-variant="palette"
          className="ui-dialog-layer no-print fixed inset-0 z-[100] flex items-start justify-center pt-[12vh] px-4"
        >
          <div
            className="ui-dialog-backdrop fixed inset-0 bg-[#030916]/55"
            onClick={() => setPaletteOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            className="ui-dialog-panel relative z-10 w-full max-w-lg bg-white border border-[#C9D8F5] overflow-hidden"
          >
            <div className="sr-only">Navigation and actions you can already access.</div>
            <div className="flex items-center gap-2.5 px-4 h-12 border-b border-[#E5EEFB]">
              <Search className="w-4 h-4 text-[#5B6B86] shrink-0" aria-hidden="true" />
              <input
                ref={paletteInputRef}
                role="combobox"
                aria-expanded="true"
                aria-controls="internal-command-list"
                aria-label="Search commands"
                value={paletteQuery}
                onChange={(e) => {
                  setPaletteQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActiveIndex((i) =>
                      filteredCommands.length ? (i + 1) % filteredCommands.length : 0
                    );
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActiveIndex((i) =>
                      filteredCommands.length
                        ? (i - 1 + filteredCommands.length) % filteredCommands.length
                        : 0
                    );
                  } else if (e.key === 'Enter' && filteredCommands[activeIndex]) {
                    e.preventDefault();
                    filteredCommands[activeIndex].run();
                  }
                }}
                placeholder="Type a command or route..."
                className="flex-1 bg-transparent text-sm text-[#0A1530] placeholder:text-[#8FA3C4] focus:outline-none"
              />
              <Button size="sm" variant="ghost" onClick={() => setPaletteOpen(false)}>
                Esc
              </Button>
            </div>

            <div className="max-h-72 overflow-y-auto p-2">
              {filteredCommands.length === 0 ? (
                <p className="py-10 text-center text-sm text-[#5B6B86]">
                  No matching commands
                </p>
              ) : (
                <ul id="internal-command-list" role="listbox" className="ui-command-list space-y-0.5">
                  {filteredCommands.map((cmd, idx) => {
                    const selected = idx === activeIndex;
                    return (
                      <li
                        key={cmd.id}
                        role="option"
                        aria-selected={selected}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={cmd.run}
                        className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm cursor-pointer ${
                          selected
                            ? 'bg-[#2A6BFF] text-white translate-x-0.5'
                            : 'text-[#0A1530] hover:bg-[#F1F5FC]'
                        }`}
                      >
                        <span className="flex items-center gap-2 font-medium truncate">
                          {cmd.id === 'act-new-lead' && <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />}
                          {cmd.id === 'act-new-doc' && <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />}
                          <span>{cmd.label}</span>
                        </span>
                        <span
                          className={`text-[11px] truncate ${
                            selected ? 'text-white/80' : 'text-[#7A8BA8]'
                          }`}
                        >
                          {cmd.hint ?? cmd.group}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="px-4 py-2 border-t border-[#E5EEFB] bg-[#F8FAFE] text-[11px] text-[#5B6B86]">
              ↑↓ to navigate · Enter to open · Escape to close
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
