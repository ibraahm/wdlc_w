import type { FeatureKey } from '@wdlc/shared/public-site/settings';
import { SITE_URL } from './public-env';

// The one place internal page paths are written. Menus, the sitemap, the
// maintenance allowlist, feature-gated links, policy dates, canonicals and
// every in-page link read from here, so moving a page (or a whole site prefix)
// is an edit to this file plus the redirects in next.config.mjs.
//
// Its only runtime import is public-env: it is read by server pages, client
// components and the edge middleware alike.

export { SITE_URL };

/** Absolute URL for a site path (canonicals, JSON-LD, sitemap). */
export const absoluteUrl = (path: string) => `${SITE_URL}${path}`;

const US = '/us';
const COMPANY = '/company';
const LEGAL = `${US}/legal`;

export type SiteRoute = {
  path: string;
  /**
   * ISO date (YYYY-MM-DD) the policy text on this page took effect. This is the
   * record customers and regulators rely on, so change it only for a real
   * revision of the text - never to an auto-generated "current" date.
   */
  effectiveDate?: string;
  /** Slug of the CMS form this page submits to. */
  formSlug?: string;
  /** Present when the page is listed in sitemap.xml. */
  sitemap?: { priority: number; changeFrequency: 'weekly' | 'monthly' };
  /** Stays reachable while maintenance mode is on (unless admin closes the forms too). */
  openDuringMaintenance?: true;
  /** Admin switch that turns the page, and every menu link to it, on or off. */
  feature?: FeatureKey;
};

const page = { priority: 0.7, changeFrequency: 'monthly' } as const;

// Declaration order is the sitemap order.
export const routes = {
  home: { path: US, sitemap: { priority: 1, changeFrequency: 'weekly' } },
  company: { path: COMPANY, sitemap: { priority: 0.9, changeFrequency: 'monthly' } },
  about: { path: `${COMPANY}/about`, sitemap: page },
  services: { path: `${US}/services`, sitemap: page },
  track: { path: `${US}/services/track`, sitemap: page },
  sendMoney: { path: `${US}/send-money`, sitemap: page },
  findAgent: { path: `${US}/find-an-agent`, sitemap: page },
  becomeAgent: { path: `${US}/agents/become-an-agent`, formSlug: 'agent-application', sitemap: page, openDuringMaintenance: true },
  agentResources: { path: `${US}/agents/resources`, sitemap: page },
  compliance: { path: `${COMPANY}/compliance`, effectiveDate: '2026-06-20', sitemap: page },
  fraud: { path: `${US}/compliance/fraud`, sitemap: page },
  report: { path: `${US}/compliance/report`, formSlug: 'suspicious-activity-report', sitemap: page, openDuringMaintenance: true },
  lawEnforcement: { path: `${COMPANY}/compliance/law-enforcement`, sitemap: page },
  complianceResources: { path: `${COMPANY}/compliance/resources`, sitemap: page },
  news: { path: `${COMPANY}/news`, sitemap: page },
  licenses: { path: `${COMPANY}/licenses`, effectiveDate: '2026-06-20', sitemap: page },
  trust: { path: `${US}/trust`, sitemap: page, feature: 'feature.trustPage' },
  help: { path: `${US}/support/help`, sitemap: page },
  contact: { path: `${US}/support/contact`, formSlug: 'contact-us', sitemap: page, openDuringMaintenance: true },
  privacy: { path: `${US}/privacy`, effectiveDate: '2026-06-20', sitemap: page, openDuringMaintenance: true },
  terms: { path: `${US}/terms`, effectiveDate: '2026-06-20', sitemap: page, openDuringMaintenance: true },
  accessibility: { path: `${US}/accessibility`, sitemap: page },
  cookies: { path: `${LEGAL}/cookies`, effectiveDate: '2026-06-20', sitemap: page },
  electronicCommunications: { path: `${LEGAL}/electronic-communications`, effectiveDate: '2026-06-20', sitemap: page },
} as const satisfies Record<string, SiteRoute>;

const allRoutes: SiteRoute[] = Object.values(routes);

// Dynamic routes.

/** USA -> country corridor page; `slug` is "usa-to-<country>". */
export const corridorPath = (slug: string) => `${routes.sendMoney.path}/${slug}`;
/** Regional landing page ("east-africa", "africa"); shares the corridor URL space. */
export const regionPath = (slug: string) => `${routes.sendMoney.path}/${slug}`;
export const agentLocationPath = (slug: string) => `${routes.findAgent.path}/${slug}`;
export const agentStatePath = (stateSlug: string) => `${routes.findAgent.path}/state/${stateSlug}`;
export const newsPostPath = (slug: string) => `${routes.news.path}/${slug}`;
/** The newsroom filtered to press releases. A view of the newsroom, not a page of its own. */
export const pressReleasesPath = `${routes.news.path}?type=press`;

/** Static routes listed in sitemap.xml, in order. */
export const sitemapRoutes = allRoutes.filter((r) => r.sitemap);

/**
 * Paths that stay up during maintenance so the public can still apply, contact
 * us and report a problem, plus the legal pages those forms link to. An entry
 * ending in "/" opens everything beneath it.
 */
const openDuringMaintenance: string[] = [
  ...allRoutes.filter((r) => r.openDuringMaintenance).map((r) => r.path),
  `${LEGAL}/`,
];

export const isOpenDuringMaintenance = (path: string) =>
  openDuringMaintenance.some((p) => (p.endsWith('/') ? path.startsWith(p) : path === p || path.startsWith(`${p}/`)));

/** Paths of pages whose admin switch is off; their menu links are hidden too. */
export function hiddenPaths(features: Record<FeatureKey, boolean>): Set<string> {
  return new Set(allRoutes.filter((r) => r.feature && !features[r.feature]).map((r) => r.path));
}
