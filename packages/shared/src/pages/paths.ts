// Where pages live. The public site is two sites, /us and /company; a page
// made in the console gets an address under one of them.

export const SITES = [
  { id: 'us', prefix: '/us', label: 'Customer site', short: 'Customer' },
  { id: 'company', prefix: '/company', label: 'Corporate site', short: 'Corporate' },
] as const;

export type SiteId = (typeof SITES)[number]['id'];

export const siteOfPath = (path: string): SiteId | null =>
  SITES.find((s) => path === s.prefix || path.startsWith(`${s.prefix}/`))?.id ?? null;

export const sitePrefix = (site: SiteId) => SITES.find((s) => s.id === site)!.prefix;
export const siteLabel = (site: SiteId) => SITES.find((s) => s.id === site)!.label;

export const MAX_SLUG_SEGMENTS = 3;
export const MAX_SLUG_LENGTH = 120;

/** "Holiday Hours 2027!" -> "holiday-hours-2027"; slashes separate parent from child and are kept. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .split('/')
    .map((part) => part.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''))
    .filter(Boolean)
    .join('/');
}

/** A page address under a site: lowercase words joined by hyphens, up to three levels. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*){0,2}$/;

/** The same rule for a whole path, as the API checks it. */
export const PAGE_PATH_PATTERN = /^\/(us|company)(?:\/[a-z0-9]+(?:-[a-z0-9]+)*){0,3}$/;

export const pagePath = (site: SiteId, slug: string) => `${sitePrefix(site)}/${slug}`;

/** The part of a page's path after its site prefix ('' for the site's home page). */
export function slugOfPath(path: string): string {
  const site = siteOfPath(path);
  return site ? path.slice(sitePrefix(site).length + 1) : path.replace(/^\//, '');
}

/**
 * Addresses a console-made page cannot take, because the site's code answers
 * there first: the pages generated from data (destinations, agent locations,
 * news posts) and the old addresses next.config.mjs redirects. An entry ending
 * in "/" covers everything beneath it.
 */
export const RESERVED_PATHS = [
  '/us/send-money/',
  '/us/find-an-agent/',
  '/us/forms',
  '/us/forms/',
  '/us/services/send-money',
  '/us/services/cash-pickup',
  '/us/services/bank-deposit',
  '/us/services/mobile-wallet',
  '/us/services/track',
  '/us/agents/partners',
  '/us/agents/teller-application',
  '/us/api',
  '/us/api/',
  '/company/news/',
  '/company/about/company',
  '/company/compliance/notices',
  '/company/api',
  '/company/api/',
] as const;

export const isReservedPath = (path: string) =>
  RESERVED_PATHS.some((p) => (p.endsWith('/') ? path.startsWith(p) : path === p));

/** Why a new page cannot have this address, or '' when it can. `taken` is every path already in use. */
export function slugProblem(site: SiteId, slug: string, taken: readonly string[]): string {
  if (!slug) return 'Give the page an address.';
  if (slug.length > MAX_SLUG_LENGTH) return `Keep the address under ${MAX_SLUG_LENGTH} characters.`;
  if (!SLUG_PATTERN.test(slug)) return 'Use lowercase letters, numbers and hyphens; a slash puts the page under another, up to three levels.';
  const path = pagePath(site, slug);
  if (isReservedPath(path)) return 'That address belongs to a part of the site built in code.';
  return taken.includes(path) ? 'Another page already has that address.' : '';
}
