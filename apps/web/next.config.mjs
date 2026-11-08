// The browser calls the backend API directly (e.g. form submissions in
// FormRenderer), so its origin must be allowlisted in connect-src.
function apiOrigin() {
  const raw = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || 'http://localhost:4000/api';
  try { return new URL(raw).origin; } catch { return 'http://localhost:4000'; }
}

const isDev = process.env.NODE_ENV !== 'production';
const scriptSrc = ["'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : [])].join(' ');

const CSP = [
  "default-src 'self'",
  `script-src ${scriptSrc}`,   // unsafe-inline needed for Next.js inline scripts; tighten with nonces in future
  // Fonts are self-hosted via next/font (served from /_next/static), so the
  // Google Fonts origins are no longer needed here.
  "style-src 'self' 'unsafe-inline' https://unpkg.com",
  "font-src 'self'",
  "img-src 'self' data: blob: https:",
  `connect-src 'self' ${apiOrigin()} https://nominatim.openstreetmap.org https://*.basemaps.cartocdn.com https://*.tile.openstreetmap.org`,
  // Allow the embedded Google Maps HQ map; without an explicit frame-src it
  // falls back to default-src 'self' and the browser blocks the iframe.
  "frame-src 'self' https://www.google.com https://maps.google.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

/** @type {import('next').NextConfig} */
const config = {
  // No `output: 'standalone'` - we run `next start`, not the standalone server,
  // so standalone only added build-time dependency tracing (extra memory/time).
  // Lint is a CI / `npm run lint` gate, not a deploy blocker - the project has a
  // pre-existing backlog. Keeps builds green while the gate runs separately.
  eslint: { ignoreDuringBuilds: true },
  env: { API_URL: process.env.API_URL || 'http://localhost:4000/api' },
  // The public site is split into a customer site (/us) and a corporate site
  // (/company). Every pre-split URL redirects permanently (301) to its new
  // home so inbound links, search rankings and CMS-stored menu links carry
  // over. Specific rules come before wildcard rules.
  async redirects() {
    const us = ['accessibility', 'agents', 'find-an-agent', 'forms', 'legal', 'privacy', 'send-money', 'services', 'support', 'terms'];
    const companyRoots = ['about', 'news', 'compliance'];
    return [
      { source: '/', destination: '/us', permanent: true },
      // Consumer-facing compliance pages live on the customer site.
      { source: '/compliance/fraud', destination: '/us/compliance/fraud', permanent: true },
      { source: '/compliance/report', destination: '/us/compliance/report', permanent: true },
      { source: '/licenses', destination: '/company/licenses', permanent: true },
      ...companyRoots.flatMap((s) => [
        { source: `/${s}`, destination: `/company/${s}`, permanent: true },
        { source: `/${s}/:path+`, destination: `/company/${s}/:path+`, permanent: true },
      ]),
      ...us.flatMap((s) => [
        { source: `/${s}`, destination: `/us/${s}`, permanent: true },
        { source: `/${s}/:path+`, destination: `/us/${s}/:path+`, permanent: true },
      ]),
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
          // Browsers ignore HSTS over plain HTTP, so this is inert in local
          // dev and only takes effect behind the TLS-terminating proxy. No
          // `preload` directive: that is a one-way, hard-to-revert commitment.
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
        ],
      },
    ];
  },
};

export default config;
