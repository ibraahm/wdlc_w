import { originOf, securityHeaders } from '@wdlc/shared/next-config/security-headers.mjs';

/** @type {import('next').NextConfig} */
const config = {
  transpilePackages: ['@wdlc/shared'],
  // No `output: 'standalone'` - we run `next start`, not the standalone server,
  // so standalone only added build-time dependency tracing (extra memory/time).
  // Lint is its own CI step (and `npm run lint`), so the build does not repeat it.
  eslint: { ignoreDuringBuilds: true },
  headers: async () =>
    // Everything, fonts included, is served from the console's own origin. The
    // one frame is the page builder's live preview, a page of the public site.
    securityHeaders({ frameSrc: [originOf(process.env.NEXT_PUBLIC_WEB_URL)].filter(Boolean) }),
};

export default config;
