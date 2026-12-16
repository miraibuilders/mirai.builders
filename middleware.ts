import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getRequestIp, isAdminIpAllowed } from '@/lib/admin/ip';

// Admin route paths that require IP allowlist
const ADMIN_PATH_PREFIXES = [
  '/admin',
  '/leadbot',
  '/dashboard',
];

// Public routes always accessible
const PUBLIC_PATH_PREFIXES = [
  '/about',
  '/services',
  '/work',
  '/blog',
  '/contact',
  '/privacy',
  '/terms',
  '/bot',
  '/forgot-password',
  '/reset-password',
  '/api/auth/request-password-reset',
  '/api/auth/reset-password',
  '/access/',
  '/u/',
  '/r/',
  '/optin/',
  '/privacy/leadbot',
  '/privacy/request',
  '/health-check',
  '/health-check/report/',
  '/api/leadbot/dnc',
  '/api/leadbot/privacy-requests',
  '/api/admin/access/redeem',
  '/api/og',
  '/api/manifest',
  '/sitemap.xml',
  '/robots.txt',
  '/api/sitemap',
  '/api/robots',
];

// Static asset extensions
const ASSET_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.svg', '.ico', '.css', '.js', '.woff', '.woff2'];

// Route redirect map: old path prefix → new path prefix (fixes missing /admin/ prefix inconsistencies)
// Order matters: more specific routes should come first
const ROUTE_REDIRECTS: Record<string, string> = {
  '/leads': '/admin/leads',
  '/cms': '/admin/cms',
  '/documents': '/admin/documents',
  '/contact-requests': '/admin/contact-requests',
  '/templates': '/admin/templates',
  '/settings': '/admin/settings',
  '/ui-kit': '/admin/ui-kit',
  '/leadbot': '/admin/leadbot',
};

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const runtime = 'nodejs';

function isPublicPath(pathname: string): boolean {
  if (pathname === '/') return true;
  return PUBLIC_PATH_PREFIXES.some((p) => {
    const base = p.endsWith('/') ? p.slice(0, -1) : p;
    return pathname === base || pathname.startsWith(base + '/');
  });
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow static assets
  const ext = pathname.slice(pathname.lastIndexOf('.'));
  if (ASSET_EXTENSIONS.includes(ext.toLowerCase())) {
    return NextResponse.next();
  }

  const isAdminRoute = ADMIN_PATH_PREFIXES.some((p) => pathname.startsWith(p));
  const isLoginRoute = pathname === '/login';
  const isAuthApi = pathname.startsWith('/api/auth');
  const isInviteRedeemApi = pathname.startsWith('/api/admin/access/redeem');
  const isPasswordResetApi =
    pathname.startsWith('/api/auth/request-password-reset') ||
    pathname.startsWith('/api/auth/reset-password');

  if (isInviteRedeemApi || isPasswordResetApi) {
    return NextResponse.next();
  }

  // Redirect common missing /admin/ prefix routes
  // Sort by length descending so longer paths match first
  if (!isAdminRoute) {
    const sortedRoutes = Object.entries(ROUTE_REDIRECTS).sort((a, b) => b[0].length - a[0].length);
    for (const [from, to] of sortedRoutes) {
      if (pathname === from || pathname.startsWith(from + '/')) {
        const newPath = pathname.replace(from, to);
        const url = request.nextUrl.clone();
        url.pathname = newPath;
        return NextResponse.redirect(url);
      }
    }
  }

  // Public marketing/content routes are available from any IP.
  if (!isAdminRoute && !isLoginRoute && !isAuthApi && isPublicPath(pathname)) {
    return NextResponse.next();
  }

  // Non-auth API routes handle their own session guards.
  if (pathname.startsWith('/api/') && !isAuthApi && !isAdminRoute) {
    return NextResponse.next();
  }

  const clientIp = getRequestIp(request.headers);

  if (isAdminRoute || isLoginRoute || isAuthApi) {
    // Local development stays usable without an allowlist.
    if (process.env.NODE_ENV !== 'development') {
      const allowed = await isAdminIpAllowed(clientIp);
      if (!allowed) {
        return new NextResponse('Not Found', {
          status: 404,
          headers: { 'Cache-Control': 'no-store' },
        });
      }
    }

    if (isAdminRoute) {
      const requestHeaders = new Headers(request.headers);
      requestHeaders.set('x-mirai-pathname', pathname);
      requestHeaders.set('x-mirai-ip', clientIp || '');
      const response = NextResponse.next({ request: { headers: requestHeaders } });
      response.headers.set('X-Admin-Restricted', 'true');
      response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      return response;
    }

    const response = NextResponse.next();
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.png$|.*\\.jpg$|.*\\.webp$|.*\\.svg$).*)'],
};
