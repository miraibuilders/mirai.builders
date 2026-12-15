import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // Allow access to remote image placeholder.
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**', // This allows any path under the hostname
      },
    ],
  },
  output: 'standalone',
  headers: async () => {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
          },
          { key: 'X-DNS-Prefetch-Control', value: 'off' },
        ],
      },
    ];
  },
  webpack: (config, {dev}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
  redirects: async () => {
    return [
      // Leads routes
      { source: '/leads', destination: '/admin/leads', permanent: false },
      { source: '/leads/:path*', destination: '/admin/leads/:path*', permanent: false },
      // CMS routes
      { source: '/cms', destination: '/admin/cms', permanent: false },
      { source: '/cms/:path*', destination: '/admin/cms/:path*', permanent: false },
      // Documents routes
      { source: '/documents', destination: '/admin/documents', permanent: false },
      { source: '/documents/:path*', destination: '/admin/documents/:path*', permanent: false },
      // Contact requests routes
      { source: '/contact-requests', destination: '/admin/contact-requests', permanent: false },
      { source: '/contact-requests/:path*', destination: '/admin/contact-requests/:path*', permanent: false },
      // Templates routes
      { source: '/templates', destination: '/admin/templates', permanent: false },
      { source: '/templates/:path*', destination: '/admin/templates/:path*', permanent: false },
      // Settings routes
      { source: '/settings', destination: '/admin/settings', permanent: false },
      { source: '/settings/:path*', destination: '/admin/settings/:path*', permanent: false },
      // UI Kit routes
      { source: '/ui-kit', destination: '/admin/ui-kit', permanent: false },
      { source: '/ui-kit/:path*', destination: '/admin/ui-kit/:path*', permanent: false },
      // Lead Bot routes
      { source: '/leadbot', destination: '/admin/leadbot', permanent: false },
      { source: '/leadbot/:path*', destination: '/admin/leadbot/:path*', permanent: false },
    ];
  },
};

export default nextConfig;
