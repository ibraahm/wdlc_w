// The security headers both Next apps send on every response. What differs
// between the apps is passed in, so each app's config shows its own exceptions.

const isDev = process.env.NODE_ENV !== 'production';

/**
 * @typedef {object} SecurityHeaderOptions
 * @property {string[]} [scriptSrc]  Origins allowed besides 'self' in script-src.
 * @property {string[]} [styleSrc]   Origins allowed besides 'self' in style-src.
 * @property {string[]} [fontSrc]    Origins allowed besides 'self' in font-src.
 * @property {string[]} [connectSrc] Origins allowed besides 'self' in connect-src.
 * @property {string[]} [frameSrc]   Origins allowed besides 'self' in frame-src.
 * @property {boolean} hsts          Send Strict-Transport-Security.
 */

/**
 * The value for a Next config's `headers()`.
 * @param {SecurityHeaderOptions} options
 */
export function securityHeaders({ scriptSrc = [], styleSrc = [], fontSrc = [], connectSrc = [], frameSrc = [], hsts }) {
  const directive = (name, ...sources) => [name, "'self'", ...sources].join(' ');
  const csp = [
    "default-src 'self'",
    // 'unsafe-inline' is needed for Next.js inline bootstrap scripts until the
    // apps move to nonces; 'unsafe-eval' only for the dev server's hot reload.
    directive('script-src', "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : []), ...scriptSrc),
    directive('style-src', "'unsafe-inline'", ...styleSrc),
    directive('font-src', ...fontSrc),
    directive('img-src', 'data:', 'blob:', 'https:'),
    // Neither app's browser code calls the backend API: server components,
    // server actions and the apps' own /api routes relay every request.
    directive('connect-src', ...connectSrc),
    // Without an explicit frame-src an iframe falls back to default-src 'self'
    // and the browser blocks it.
    directive('frame-src', ...frameSrc),
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');

  return [
    {
      source: '/(.*)',
      headers: [
        { key: 'Content-Security-Policy', value: csp },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        // Browsers ignore HSTS over plain HTTP, so it is inert in local dev
        // and only takes effect behind the TLS-terminating proxy. No `preload`
        // directive: that is a one-way, hard-to-revert commitment.
        ...(hsts ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }] : []),
      ],
    },
  ];
}
