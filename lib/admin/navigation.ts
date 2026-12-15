import type { AdminRole } from './types';

export interface NavItem {
  label: string;
  href: string;
  group: 'Work' | 'Lead Bot' | 'Documents' | 'Content' | 'Admin';
  icon:
    | 'dashboard'
    | 'leads'
    | 'inbox'
    | 'documents'
    | 'mail'
    | 'cms'
    | 'site'
    | 'review'
    | 'sources'
    | 'dnc'
    | 'kit'
    | 'bot'
    | 'discovery'
    | 'campaigns'
    | 'sends'
    | 'settings'
    | 'security';
  roles: AdminRole[];
}

export const ADMIN_NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    group: 'Work',
    icon: 'dashboard',
    roles: ['admin', 'editor', 'viewer', 'user'],
  },
  {
    label: 'Leads',
    href: '/leads',
    group: 'Work',
    icon: 'leads',
    roles: ['admin', 'editor', 'viewer'],
  },
  {
    label: 'Contact requests',
    href: '/contact-requests',
    group: 'Work',
    icon: 'inbox',
    roles: ['admin', 'editor'],
  },
  {
    label: 'Overview',
    href: '/leadbot',
    group: 'Lead Bot',
    icon: 'bot',
    roles: ['admin', 'editor', 'viewer'],
  },
  {
    label: 'Discovery',
    href: '/leadbot/discovery',
    group: 'Lead Bot',
    icon: 'discovery',
    roles: ['admin', 'editor', 'viewer'],
  },
  {
    label: 'Review & confirm',
    href: '/leadbot/review',
    group: 'Lead Bot',
    icon: 'review',
    roles: ['admin', 'editor', 'viewer'],
  },
  {
    label: 'Campaigns',
    href: '/leadbot/campaigns',
    group: 'Lead Bot',
    icon: 'campaigns',
    roles: ['admin', 'editor', 'viewer'],
  },
  {
    label: 'Send log',
    href: '/leadbot/sends',
    group: 'Lead Bot',
    icon: 'sends',
    roles: ['admin', 'editor', 'viewer'],
  },
  {
    label: 'Source health',
    href: '/leadbot/sources',
    group: 'Lead Bot',
    icon: 'sources',
    roles: ['admin', 'editor', 'viewer'],
  },
  {
    label: 'LB Settings',
    href: '/leadbot/settings',
    group: 'Lead Bot',
    icon: 'settings',
    roles: ['admin', 'editor', 'viewer'],
  },
  {
    label: 'Documents',
    href: '/documents',
    group: 'Documents',
    icon: 'documents',
    roles: ['admin', 'editor', 'viewer', 'user'],
  },
  {
    label: 'Email templates',
    href: '/templates',
    group: 'Documents',
    icon: 'mail',
    roles: ['admin', 'editor', 'viewer'],
  },
  {
    label: 'CMS',
    href: '/cms',
    group: 'Content',
    icon: 'cms',
    roles: ['admin', 'editor', 'viewer'],
  },
  {
    label: 'Site settings',
    href: '/cms/site',
    group: 'Content',
    icon: 'site',
    roles: ['admin'],
  },
  {
    label: 'Review queue',
    href: '/leads/review',
    group: 'Admin',
    icon: 'review',
    roles: ['admin'],
  },
  {
    label: 'Sources',
    href: '/leads/sources',
    group: 'Admin',
    icon: 'sources',
    roles: ['admin'],
  },
  {
    label: 'DNC',
    href: '/settings/dnc',
    group: 'Admin',
    icon: 'dnc',
    roles: ['admin'],
  },
  {
    label: 'Access & security',
    href: '/admin/security',
    group: 'Admin',
    icon: 'security',
    roles: ['admin'],
  },
  {
    label: 'UI kit',
    href: '/ui-kit',
    group: 'Admin',
    icon: 'kit',
    roles: ['admin', 'editor'],
  },
];

export const NAV_GROUP_ORDER: NavItem['group'][] = [
  'Work',
  'Lead Bot',
  'Documents',
  'Content',
  'Admin',
];

export function canEnqueueScan(role: AdminRole): boolean {
  return role === 'admin' || role === 'editor';
}

export function canAccessCms(role: AdminRole): boolean {
  return role === 'admin' || role === 'editor' || role === 'viewer';
}

export function isAdminRole(role: AdminRole): boolean {
  return role === 'admin';
}

export function getVisibleNavItems(role: AdminRole): NavItem[] {
  return ADMIN_NAV_ITEMS.filter((item) => item.roles.includes(role));
}

export function isNavActive(pathname: string, href: string): boolean {
  if (href === '/dashboard') return pathname === '/dashboard';
  if (href === '/leadbot') return pathname === '/leadbot';
  if (href === '/leads') {
    return (
      pathname === '/leads' ||
      (pathname.startsWith('/leads/') &&
        !pathname.startsWith('/leads/review') &&
        !pathname.startsWith('/leads/sources'))
    );
  }
  if (href === '/cms') {
    return pathname === '/cms' || (pathname.startsWith('/cms/') && !pathname.startsWith('/cms/site'));
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

const ROUTE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  leads: 'Leads',
  leadbot: 'Lead Bot',
  discovery: 'Discovery',
  prospects: 'Prospects',
  campaigns: 'Campaigns',
  sends: 'Send log',
  new: 'New',
  edit: 'Edit',
  review: 'Review queue',
  sources: 'Sources',
  'contact-requests': 'Contact requests',
  documents: 'Documents',
  templates: 'Email templates',
  cms: 'CMS',
  posts: 'Posts',
  site: 'Site settings',
  authors: 'Authors',
  media: 'Media',
  settings: 'Settings',
  dnc: 'DNC',
  security: 'Access & security',
  'ui-kit': 'UI kit',
};

export function buildBreadcrumbs(pathname: string): BreadcrumbItem[] {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length === 0) return [{ label: 'Dashboard' }];

  const crumbs: BreadcrumbItem[] = [];
  let acc = '';
  parts.forEach((part, idx) => {
    acc += `/${part}`;
    if ((part === 'settings' && parts[idx - 1] !== 'leadbot') || part === 'posts') return;
    const isLast = idx === parts.length - 1;
    const label = ROUTE_LABELS[part] ?? part;
    crumbs.push(isLast ? { label } : { label, href: acc });
  });
  return crumbs;
}
