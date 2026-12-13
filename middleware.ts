import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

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
  '/u/',
  '/r/',
  '/optin/',
  '/privacy/leadbot',
  '/privacy/request',
  '/login',
  '/api/auth',
  '/api/leadbot/dnc',
  '/api/leadbot/privacy-requests',
  '/api/og',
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

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow static assets
  const ext = pathname.slice(pathname.lastIndexOf('.'));
  if (ASSET_EXTENSIONS.includes(ext.toLowerCase())) {
    return NextResponse.next();
  }

  // Allow public routes (exact path or path-segment boundary — never a bare-prefix match)
  if (
    pathname === '/' ||
    PUBLIC_PATH_PREFIXES.some((p) => {
      const base = p.endsWith('/') ? p.slice(0, -1) : p;
      return pathname === base || pathname.startsWith(base + '/');
    })
  ) {
    return NextResponse.next();
  }

  // Allow API routes (they handle their own auth)
  if (pathname.startsWith('/api/')) {
    return NextResponse.next();
  }

  // Redirect common missing /admin/ prefix routes
  // Sort by length descending so longer paths match first
  const sortedRoutes = Object.entries(ROUTE_REDIRECTS).sort((a, b) => b[0].length - a[0].length);
  for (const [from, to] of sortedRoutes) {
    if (pathname === from || pathname.startsWith(from + '/')) {
      const newPath = pathname.replace(from, to);
      const url = request.nextUrl.clone();
      url.pathname = newPath;
      return NextResponse.redirect(url);
    }
  }

  // Get client IP
  const forwardedFor = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  const clientIp = forwardedFor ? forwardedFor.split(',')[0].trim() : (realIp || 'unknown');

  // Check if this is an admin route
  const isAdminRoute = ADMIN_PATH_PREFIXES.some((p) => pathname.startsWith(p));

  if (isAdminRoute) {
    // In development, allow access.
    if (process.env.NODE_ENV === 'development') {
      const response = NextResponse.next();
      response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
      return response;
    }

    // In production, enforce an optional IP allowlist (comma-separated ADMIN_ALLOWED_IPS).
    // If unset, fall back to no-store + restriction header (no lockout).
    const allowedIps = (process.env.ADMIN_ALLOWED_IPS || '')
      .split(',')
      .map((ip) => ip.trim())
      .filter(Boolean);

    if (allowedIps.length > 0 && !allowedIps.includes(clientIp)) {
      return new NextResponse('Not Found', {
        status: 404,
        headers: { 'Cache-Control': 'no-store' },
      });
    }

    const response = NextResponse.next();
    response.headers.set('X-Admin-Restricted', 'true');
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.png$|.*\\.jpg$|.*\\.webp$|.*\\.svg$).*)'],
};
