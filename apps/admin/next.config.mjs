const isDev = process.env.NODE_ENV !== 'production';
const scriptSrc = [
  "'self'",
  "'unsafe-inline'",            // Next.js inline bootstrap scripts
  'https://accounts.google.com', // Google Identity Services (gsi/client)
  ...(isDev ? ["'unsafe-eval'"] : []),
].join(' ');

const CSP = [
  "default-src 'self'",
  `script-src ${scriptSrc}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  // The browser never calls the backend API itself: server actions and the
  // /api route handlers relay every request.
  "connect-src 'self' https://accounts.google.com",
  // Google sign-in renders its prompt/button in an iframe.
  "frame-src 'self' https://accounts.google.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

/** @type {import('next').NextConfig} */
const config = {
  // No `output: 'standalone'` - we run `next start`, not the standalone server,
  // so standalone only added build-time dependency tracing (extra memory/time).
  // Lint is a CI / `npm run lint` gate, not a deploy blocker — the project has a
  // pre-existing backlog. Keeps builds green while the gate runs separately.
  eslint: { ignoreDuringBuilds: true },
  // Pages folded into their section (old bookmarks keep working).
  async redirects() {
    return [
      { source: '/tellers', destination: '/applications?type=teller', permanent: true },
      { source: '/regional-offices', destination: '/branches?view=offices', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: CSP },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default config;
