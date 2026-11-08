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

// Fonts (next/font/local) and Leaflet are bundled, so no third-party style or
// font origins are needed.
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
  // Lint is a CI / `npm run lint` gate, not a deploy blocker - the project has a
  // pre-existing backlog. Keeps builds green while the gate runs separately.
  eslint: { ignoreDuringBuilds: true },
  env: { API_URL: process.env.API_URL || 'http://localhost:4000/api' },
  // The public site is split into a customer site (/us) and a corporate site
  // (/company). Every pre-split URL redirects permanently (301) to its new
  // home, in one hop, so inbound links, search rankings and CMS-stored menu
  // links carry over. This also folds in the earlier consolidations (services
  // sub-pages, about/company, news/press, compliance/notices) and the corridor
  // rename (/send-money/djibouti -> /send-money/usa-to-djibouti). Specific
  // rules come before wildcard rules.
  async redirects() {
    const P = (source, destination) => ({ source, destination, permanent: true });
    const us = ['accessibility', 'agents', 'find-an-agent', 'forms', 'legal', 'privacy', 'support', 'terms', 'trust'];
    return [
      P('/', '/us'),

      // Corridors: old single-country slugs normalise to usa-to-<country>,
      // under /us; everything else under /send-money moves as-is.
      P('/send-money/:country((?!usa-to-|east-africa$|africa$)[^/]+)', '/us/send-money/usa-to-:country'),
      P('/us/send-money/:country((?!usa-to-|east-africa$|africa$)[^/]+)', '/us/send-money/usa-to-:country'),
      P('/send-money', '/us/send-money'),
      P('/send-money/:path+', '/us/send-money/:path+'),

      // Services: the payout sub-pages were consolidated into /services.
      P('/services/send-money', '/us/send-money'),
      P('/us/services/send-money', '/us/send-money'),
      ...['cash-pickup', 'bank-deposit', 'mobile-wallet'].flatMap((s) => [
        P(`/services/${s}`, `/us/services#${s}`),
        P(`/us/services/${s}`, `/us/services#${s}`),
      ]),
      P('/services', '/us/services'),
      P('/services/:path+', '/us/services/:path+'),

      // Corporate pages, with the earlier consolidations.
      P('/about/company', '/company/about'),
      P('/company/about/company', '/company/about'),
      P('/about', '/company/about'),
      P('/about/:path+', '/company/about/:path+'),
      // Must stay a redirect: without it /news/press would be read as an article slug.
      P('/news/press', '/company/news?type=press'),
      P('/company/news/press', '/company/news?type=press'),
      P('/news', '/company/news'),
      P('/news/:path+', '/company/news/:path+'),
      P('/licenses', '/company/licenses'),
      P('/compliance/notices', '/us/agents/resources#notices'),
      P('/company/compliance/notices', '/us/agents/resources#notices'),
      // Consumer-facing compliance pages live on the customer site; the
      // program pages on the corporate site.
      P('/compliance/fraud', '/us/compliance/fraud'),
      P('/compliance/report', '/us/compliance/report'),
      P('/compliance', '/company/compliance'),
      P('/compliance/:path+', '/company/compliance/:path+'),

      // Everything else a U.S. customer uses.
      ...us.flatMap((s) => [P(`/${s}`, `/us/${s}`), P(`/${s}/:path+`, `/us/${s}/:path+`)]),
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
