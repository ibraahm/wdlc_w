import { securityHeaders } from '@wdlc/shared/next-config/security-headers.mjs';

/** @type {import('next').NextConfig} */
const config = {
  transpilePackages: ['@wdlc/shared'],
  // No `output: 'standalone'` - we run `next start`, not the standalone server,
  // so standalone only added build-time dependency tracing (extra memory/time).
  // Lint is its own CI step (and `npm run lint`), so the build does not repeat it.
  eslint: { ignoreDuringBuilds: true },
  // Pages folded into their section (old bookmarks keep working).
  async redirects() {
    return [
      { source: '/tellers', destination: '/applications?type=teller', permanent: true },
      { source: '/regional-offices', destination: '/branches?view=offices', permanent: true },
    ];
  },
  headers: async () =>
    securityHeaders({
      // Google Identity Services (gsi/client) for Google sign-in: its script,
      // its stylesheet, its token calls and the iframe it renders the button in.
      scriptSrc: ['https://accounts.google.com'],
      // The fonts are loaded from Google Fonts (app/layout.tsx).
      styleSrc: ['https://fonts.googleapis.com', 'https://accounts.google.com'],
      fontSrc: ['https://fonts.gstatic.com'],
      connectSrc: ['https://accounts.google.com'],
      frameSrc: ['https://accounts.google.com'],
      hsts: false,
    }),
};

export default config;
