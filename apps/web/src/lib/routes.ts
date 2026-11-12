import type { FeatureKey } from '@wdlc/shared/public-site/settings';

// The one place internal page paths are written. Menus, the sitemap, the
// maintenance allowlist, feature-gated links, policy dates, canonicals and
// every in-page link read from here, so moving a page (or a whole site prefix)
// is an edit to this file plus the redirects in next.config.mjs.
//
// Imports nothing at runtime: it is read by server pages, client components
// and the edge middleware alike.

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://worlddirectlink.com';

/** Absolute URL for a site path (canonicals, JSON-LD, sitemap). */
export const absoluteUrl = (path: string) => `${SITE_URL}${path}`;

const US = '/us';
const COMPANY = '/company';
const LEGAL = `${US}/legal`;
const FORMS = `${US}/forms`;

/** The bare domain root. Not a page: next.config.mjs redirects it to the customer home. */
export const SITE_ROOT = '/';

export type SiteRoute = {
  path: string;
  /** Slug of the CMS page that can override this page's metadata and content. */
  cmsSlug?: string;
  /**
   * ISO date (YYYY-MM-DD) the policy text on this page took effect. This is the
   * record customers and regulators rely on, so change it only for a real
   * revision of the text - never to an auto-generated "current" date.
   */
  effectiveDate?: string;
  /**
   * Slug of the CMS form this page submits to. The page is that form's only
   * address: the generic form page refuses the slug.
   */
  formSlug?: string;
  /** Present when the page is listed in sitemap.xml. */
  sitemap?: { priority: number; changeFrequency: 'weekly' | 'monthly' };
  /** Stays reachable while maintenance mode is on (unless admin closes the forms too). */
  openDuringMaintenance?: true;
  /** Admin switch that turns the page, and every menu link to it, on or off. */
  feature?: FeatureKey;
  /**
   * False where the page's metadata has never carried a self-referencing
   * canonical. Kept as-is so search-visible output does not change silently;
   * these pages most likely should emit one.
   */
  canonical?: false;
};

const page = { priority: 0.7, changeFrequency: 'monthly' } as const;

// Declaration order is the sitemap order.
export const routes = {
  home: { path: US, cmsSlug: 'home', sitemap: { priority: 1, changeFrequency: 'weekly' } },
  company: { path: COMPANY, sitemap: { priority: 0.9, changeFrequency: 'monthly' } },
  about: { path: `${COMPANY}/about`, cmsSlug: 'about', sitemap: page, canonical: false },
  services: { path: `${US}/services`, cmsSlug: 'services', sitemap: page, canonical: false },
  track: { path: `${US}/services/track`, cmsSlug: 'services/track', sitemap: page, canonical: false },
  sendMoney: { path: `${US}/send-money`, sitemap: page },
  findAgent: { path: `${US}/find-an-agent`, sitemap: page },
  becomeAgent: { path: `${US}/agents/become-an-agent`, cmsSlug: 'agents/become-an-agent', formSlug: 'agent-application', sitemap: page, openDuringMaintenance: true, canonical: false },
  agentResources: { path: `${US}/agents/resources`, cmsSlug: 'agents/resources', sitemap: page },
  partners: { path: `${US}/agents/partners`, cmsSlug: 'agents/partners', sitemap: page },
  compliance: { path: `${COMPANY}/compliance`, cmsSlug: 'compliance', effectiveDate: '2026-06-20', sitemap: page, canonical: false },
  fraud: { path: `${US}/compliance/fraud`, cmsSlug: 'compliance/fraud', sitemap: page },
  report: { path: `${US}/compliance/report`, cmsSlug: 'compliance/report', formSlug: 'suspicious-activity-report', sitemap: page, openDuringMaintenance: true, canonical: false },
  lawEnforcement: { path: `${COMPANY}/compliance/law-enforcement`, cmsSlug: 'compliance/law-enforcement', sitemap: page },
  complianceResources: { path: `${COMPANY}/compliance/resources`, cmsSlug: 'compliance/resources', sitemap: page },
  news: { path: `${COMPANY}/news`, cmsSlug: 'news', sitemap: page, canonical: false },
  licenses: { path: `${COMPANY}/licenses`, cmsSlug: 'licenses', effectiveDate: '2026-06-20', sitemap: page, canonical: false },
  trust: { path: `${US}/trust`, sitemap: page, feature: 'feature.trustPage' },
  help: { path: `${US}/support/help`, cmsSlug: 'support/help', sitemap: page },
  contact: { path: `${US}/support/contact`, cmsSlug: 'support/contact', formSlug: 'contact-us', sitemap: page, openDuringMaintenance: true },
  privacy: { path: `${US}/privacy`, cmsSlug: 'privacy', effectiveDate: '2026-06-20', sitemap: page, openDuringMaintenance: true },
  terms: { path: `${US}/terms`, cmsSlug: 'terms', effectiveDate: '2026-06-20', sitemap: page, openDuringMaintenance: true },
  accessibility: { path: `${US}/accessibility`, cmsSlug: 'accessibility', sitemap: page },
  cookies: { path: `${LEGAL}/cookies`, cmsSlug: 'legal/cookies', effectiveDate: '2026-06-20', sitemap: page },
  electronicCommunications: { path: `${LEGAL}/electronic-communications`, cmsSlug: 'legal/electronic-communications', effectiveDate: '2026-06-20', sitemap: page },
  // CMS forms and the teller application are transactional, not content, so
  // they are left out of the sitemap.
  tellerApplication: { path: `${US}/agents/teller-application`, openDuringMaintenance: true },
} as const satisfies Record<string, SiteRoute>;

type RouteKey = keyof typeof routes;

const allRoutes: SiteRoute[] = Object.values(routes);

// Dynamic routes.

/** USA -> country corridor page; `slug` is "usa-to-<country>". */
export const corridorPath = (slug: string) => `${routes.sendMoney.path}/${slug}`;
/** Regional landing page ("east-africa", "africa"); shares the corridor URL space. */
export const regionPath = (slug: string) => `${routes.sendMoney.path}/${slug}`;
export const agentLocationPath = (slug: string) => `${routes.findAgent.path}/${slug}`;
export const agentStatePath = (stateSlug: string) => `${routes.findAgent.path}/state/${stateSlug}`;
export const newsPostPath = (slug: string) => `${routes.news.path}/${slug}`;

// No page in the table submits to 'complaint', but the generic form page has
// always refused it too.
const dedicatedFormSlugs = new Set(['complaint', ...allRoutes.flatMap((r) => (r.formSlug ? [r.formSlug] : []))]);

/** True for a CMS form the generic form page must not serve. */
export const hasDedicatedFormPage = (slug: string) => dedicatedFormSlugs.has(slug);

/** Static routes listed in sitemap.xml, in order. */
export const sitemapRoutes = allRoutes.filter((r) => r.sitemap);

/**
 * Paths that stay up during maintenance so the public can still apply, contact
 * us and report a problem, plus the legal pages those forms link to. An entry
 * ending in "/" opens everything beneath it.
 */
const openDuringMaintenance: string[] = [
  ...allRoutes.filter((r) => r.openDuringMaintenance).map((r) => r.path),
  `${FORMS}/`,
  `${LEGAL}/`,
];

export const isOpenDuringMaintenance = (path: string) =>
  openDuringMaintenance.some((p) => (p.endsWith('/') ? path.startsWith(p) : path === p || path.startsWith(`${p}/`)));

/** Paths of pages whose admin switch is off; their menu links are hidden too. */
export function hiddenPaths(features: Record<FeatureKey, boolean>): Set<string> {
  return new Set(allRoutes.filter((r) => r.feature && !features[r.feature]).map((r) => r.path));
}
