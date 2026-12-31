import { securityHeaders } from '@wdlc/shared/next-config/security-headers.mjs';

// MUST MATCH CANVAS_PATH in packages/shared/src/pages/canvas.ts (a .ts file,
// which this config cannot import); security-headers.test.ts compares them.
const CANVAS_PATH = '/builder-canvas';

/** @type {import('next').NextConfig} */
const config = {
  transpilePackages: ['@wdlc/shared'],
  // No `output: 'standalone'` - we run `next start`, not the standalone server,
  // so standalone only added build-time dependency tracing (extra memory/time).
  // Lint is its own CI step (and `npm run lint`), so the build does not repeat it.
  eslint: { ignoreDuringBuilds: true },
  // The public site is split into a customer site (/us) and a corporate site
  // (/company). Every pre-split URL redirects permanently (301) to its new
  // home, in one hop, so inbound links, search rankings and CMS-stored menu
  // links carry over. This also folds in the earlier consolidations (services
  // sub-pages, about/company, news/press, compliance/notices) and the corridor
  // rename (/send-money/djibouti -> /send-money/usa-to-djibouti). Specific
  // rules come before wildcard rules.
  async redirects() {
    const P = (source, destination) => ({ source, destination, permanent: true });
    const us = ['accessibility', 'agents', 'find-an-agent', 'legal', 'privacy', 'support', 'terms', 'trust'];
    return [
      P('/', '/us'),

      // Removed pages: the partners page and the teller application give way
      // to the agent application, the generic form pages to the contact page.
      ...['/agents', '/us/agents'].flatMap((agents) => [
        P(`${agents}/partners`, '/us/agents/become-an-agent'),
        P(`${agents}/teller-application`, '/us/agents/become-an-agent'),
      ]),
      P('/forms', '/us/support/contact'),
      P('/forms/:slug+', '/us/support/contact'),
      P('/us/forms', '/us/support/contact'),
      P('/us/forms/:slug+', '/us/support/contact'),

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
      // The check-on-a-transfer page was removed in favour of the contact page.
      P('/services/track', '/us/support/contact'),
      P('/us/services/track', '/us/support/contact'),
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
  // The newsroom's filtered views keep their query-string address and are
  // served from prerendered pages (app/company/news/view/[filter]).
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: '/company/news',
          has: [{ type: 'query', key: 'type', value: '(?<filter>news|press)' }],
          destination: '/company/news/view/:filter',
        },
      ],
    };
  },
  // Fonts (next/font/local) and Leaflet are bundled, so no third-party style
  // or font origins are needed.
  headers: async () => [
    ...securityHeaders({
      // Map tiles for the agent locator.
      connectSrc: ['https://*.tile.openstreetmap.org'],
      // The embedded Google Maps HQ map.
      frameSrc: ['https://www.google.com', 'https://maps.google.com'],
      // The page builder in the admin console shows its live preview by
      // framing this one page. Read when the site is built, like every
      // header here; with ADMIN_URL unset nothing may frame the site.
      framed: { path: CANVAS_PATH, by: process.env.ADMIN_URL ?? '' },
    }),
    // Files in public/ are otherwise revalidated on every use.
    { source: '/flags/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
  ],
};

export default config;
