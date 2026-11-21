import { securityHeaders } from '@wdlc/shared/next-config/security-headers.mjs';

/** @type {import('next').NextConfig} */
const config = {
  transpilePackages: ['@wdlc/shared'],
  // No `output: 'standalone'` - we run `next start`, not the standalone server,
  // so standalone only added build-time dependency tracing (extra memory/time).
  // Lint is its own CI step (and `npm run lint`), so the build does not repeat it.
  eslint: { ignoreDuringBuilds: true },
  headers: async () =>
    securityHeaders({
      // The fonts are loaded from Google Fonts (app/layout.tsx).
      styleSrc: ['https://fonts.googleapis.com'],
      fontSrc: ['https://fonts.gstatic.com'],
    }),
};

export default config;
