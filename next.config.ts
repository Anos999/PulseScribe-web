import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Enable React strict mode for catching subtle bugs
  reactStrictMode: true,

  // Expose only public-safe env vars to the browser bundle.
  // Secret keys (SUPABASE_SERVICE_ROLE_KEY, STRIPE_SECRET_KEY, etc.)
  // must NEVER appear here — they belong in process.env only.
  env: {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
    NEXT_PUBLIC_GITHUB_OWNER: process.env.NEXT_PUBLIC_GITHUB_OWNER ?? 'pulsescribe',
    NEXT_PUBLIC_GITHUB_REPO: process.env.NEXT_PUBLIC_GITHUB_REPO ?? 'pulsescribe',
    NEXT_PUBLIC_APP_VERSION: process.env.NEXT_PUBLIC_APP_VERSION ?? '0.1.0',
    NEXT_PUBLIC_STRIPE_PLUS_LINK: process.env.NEXT_PUBLIC_STRIPE_PLUS_LINK ?? '#',
    NEXT_PUBLIC_STRIPE_PRO_LINK: process.env.NEXT_PUBLIC_STRIPE_PRO_LINK ?? '#',
  },

  // Security headers for every response
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com",
              "img-src 'self' data: blob: https:",
              "connect-src 'self' https://*.supabase.co https://api.stripe.com",
            ].join('; '),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
