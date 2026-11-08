// The browser calls the backend API directly (e.g. form submissions in
// FormRenderer), so its origin must be allowlisted in connect-src.
function apiOrigin() {
  const raw = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || 'http://localhost:4000/api';
  try { return new URL(raw).origin; } catch { return 'http://localhost:4000'; }
}

const isDev = process.env.NODE_ENV !== 'production';
// The Freshdesk widget loads its script and iframe from Freshworks and calls
// the Freshdesk API, so those origins are allowed only when it's configured.
const freshdesk = process.env.NEXT_PUBLIC_FRESHDESK_WIDGET_ID
  ? ['https://*.freshworks.com', 'https://*.freshdesk.com']
  : [];
const scriptSrc = ["'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : []), ...freshdesk].join(' ');

const CSP = [
  "default-src 'self'",
  `script-src ${scriptSrc}`,   // unsafe-inline needed for Next.js inline scripts; tighten with nonces in future
  "style-src 'self' 'unsafe-inline'",
  ["font-src 'self'", ...freshdesk].join(' '),
  "img-src 'self' data: blob: https:",
  [`connect-src 'self' ${apiOrigin()} https://nominatim.openstreetmap.org https://*.basemaps.cartocdn.com https://*.tile.openstreetmap.org`, ...freshdesk].join(' '),
  // Allow the embedded Google Maps HQ map; without an explicit frame-src it
  // falls back to default-src 'self' and the browser blocks the iframe.
  ["frame-src 'self' https://www.google.com https://maps.google.com", ...freshdesk].join(' '),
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
  env: { API_URL: process.env.API_URL || 'http://localhost:4000/api' },
  async redirects() {
    return [
      // Corridor URLs moved from /send-money/djibouti to /send-money/usa-to-djibouti.
      {
        source: '/send-money/:country((?!usa-to-|east-africa$|africa$)[^/]+)',
        destination: '/send-money/usa-to-:country',
        permanent: true,
      },
      // Pages consolidated into one place (Oct 2026). Old URLs keep working.
      { source: '/services/send-money', destination: '/send-money', permanent: true },
      { source: '/services/cash-pickup', destination: '/services#cash-pickup', permanent: true },
      { source: '/services/bank-deposit', destination: '/services#bank-deposit', permanent: true },
      { source: '/services/mobile-wallet', destination: '/services#mobile-wallet', permanent: true },
      { source: '/about/company', destination: '/about', permanent: true },
      // Must stay a redirect: without it /news/press would be read as a news article slug.
      { source: '/news/press', destination: '/news?type=press', permanent: true },
      { source: '/compliance/notices', destination: '/agents/resources#notices', permanent: true },
      // Trust & Safety hub folded into the Compliance hub (Nov 2026).
      { source: '/trust', destination: '/compliance', permanent: true },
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
