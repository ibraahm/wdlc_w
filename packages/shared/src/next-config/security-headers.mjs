// The security headers both Next apps send on every response. What differs
// between the apps is passed in, so each app's config shows its own exceptions.

/**
 * @typedef {object} SecurityHeaderOptions
 * @property {string[]} [styleSrc]   Origins allowed besides 'self' in style-src.
 * @property {string[]} [fontSrc]    Origins allowed besides 'self' in font-src.
 * @property {string[]} [connectSrc] Origins allowed besides 'self' in connect-src.
 * @property {string[]} [frameSrc]   Origins allowed besides 'self' in frame-src.
 * @property {{ path: string, by: string }} [framed]
 *   One page another origin may show in a frame: the page builder's canvas on
 *   the website, framed by the admin console. Every other page refuses framing.
 */

/** `https://admin.example.com` from a configured URL; '' when it is unset or not a URL. */
export function originOf(url) {
  try {
    return new URL(url).origin;
  } catch {
    return '';
  }
}

/**
 * The value for a Next config's `headers()`.
 * @param {SecurityHeaderOptions} options
 */
export function securityHeaders({ styleSrc = [], fontSrc = [], connectSrc = [], frameSrc = [], framed } = {}) {
  const isDev = process.env.NODE_ENV !== 'production';
  const directive = (name, ...sources) => [name, "'self'", ...sources].join(' ');
  const csp = (frameAncestors) => [
    "default-src 'self'",
    // 'unsafe-inline' is needed for Next.js inline bootstrap scripts until the
    // apps move to nonces; 'unsafe-eval' only for the dev server's hot reload.
    directive('script-src', "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : [])),
    directive('style-src', "'unsafe-inline'", ...styleSrc),
    directive('font-src', ...fontSrc),
    directive('img-src', 'data:', 'blob:', 'https:'),
    // Neither app's browser code calls the backend API: server components,
    // server actions and the apps' own /api routes relay every request.
    directive('connect-src', ...connectSrc),
    // Without an explicit frame-src an iframe falls back to default-src 'self'
    // and the browser blocks it.
    directive('frame-src', ...frameSrc),
    `frame-ancestors ${frameAncestors}`,
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');

  const always = [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    // Production only, where both apps sit behind the TLS-terminating
    // proxy (browsers ignore HSTS over plain HTTP). No `preload` directive:
    // that is a one-way, hard-to-revert commitment.
    ...(!isDev ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }] : []),
  ];
  const unframed = [
    { key: 'Content-Security-Policy', value: csp("'none'") },
    { key: 'X-Frame-Options', value: 'DENY' },
    ...always,
  ];

  // The framed page is carved out of the rule for everything else rather than
  // overridden after it: X-Frame-Options has no "this origin only" value, so
  // that page must not be sent the header at all.
  const framedBy = framed && originOf(framed.by);
  if (!framedBy) return [{ source: '/(.*)', headers: unframed }];
  const name = framed.path.replace(/^\//, '');
  return [
    { source: `/((?!${name}$).*)`, headers: unframed },
    { source: `/${name}`, headers: [{ key: 'Content-Security-Policy', value: csp(framedBy) }, ...always] },
  ];
}
