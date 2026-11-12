import { cache } from 'react';
import { fetchJson } from './backend';
import { defaultNetworkCountries } from './networkDefaults';
import { SITE_URL } from './routes';
import { decodeSettings, type SettingRow } from './settings';

const BRAND = 'World Direct Link';

// Titles carry the brand exactly once: the root layout sets no title template,
// so a title that already includes the brand is used as-is and one that
// doesn't gets the suffix. Kept as a helper for pages with static metadata.
export function pageTitle(raw: string): string {
  return raw.includes(BRAND) ? raw : `${raw} | ${BRAND}`;
}

export type CmsNavItem = {
  id: string;
  label: string;
  href: string;
  location: string;
  column?: string | null;
  order: number;
  visible: boolean;
  children?: CmsNavItem[];
};

export type CmsFooterColumn = { title: string; links: { label: string; href: string }[] };

export type CmsPage = {
  slug: string;
  title: string;
  description?: string;
  seoTitle?: string;
  seoDescription?: string;
  blocks: unknown[];
  status: string;
};

// React cache() deduplicates calls with the same slug within a single request -
// generateMetadata and the page component both call this but only one fetch fires.
export const getCmsPage = cache((slug: string) =>
  fetchJson<CmsPage | null>(`/cms/pages/published/${slug}`, { fallback: null, revalidate: 60, missingOk: true }));

// Every visible menu item, all locations, in one request per render.
const getNavItems = cache(() => fetchJson<CmsNavItem[] | null>('/cms/nav', { fallback: null, revalidate: 60 }));

async function navAt(location: 'HEADER' | 'UTILITY' | 'FOOTER'): Promise<CmsNavItem[] | null> {
  const items = await getNavItems();
  return Array.isArray(items) ? items.filter((i) => i.location === location && i.visible) : null;
}

export const getCmsNav = () => navAt('HEADER');
export const getCmsUtilityNav = () => navAt('UTILITY');

// Footer link columns, grouped by each item's `column`. Returns null when no
// CMS footer items exist so the caller can fall back to its static defaults.
export async function getCmsFooterNav(): Promise<CmsFooterColumn[] | null> {
  const footer = await navAt('FOOTER');
  if (!footer || footer.length === 0) return null;

  const cols: CmsFooterColumn[] = [];
  for (const item of [...footer].sort((a, b) => a.order - b.order)) {
    const title = item.column?.trim() || 'More';
    let col = cols.find((c) => c.title === title);
    if (!col) {
      col = { title, links: [] };
      cols.push(col);
    }
    col.links.push({ label: item.label, href: item.href });
  }
  return cols;
}

export type CmsFormField = {
  id: string;
  type: string;
  name: string;
  label: string;
  placeholder?: string;
  required?: boolean;
  options?: string[];
  width?: 'full' | 'half';
  helpText?: string;
};

export type CmsForm = {
  id: string;
  slug: string;
  name: string;
  description?: string;
  fields: CmsFormField[];
  status: string;
  submitLabel: string;
  successMessage: string;
  recaptcha: boolean;
};

/** A published, CMS-built form by slug. */
export const getCmsForm = cache((slug: string) =>
  fetchJson<CmsForm | null>(`/cms/forms/${slug}`, { fallback: null, revalidate: 60, missingOk: true }));

export type CmsNetworkCountry = {
  id: string;
  name: string;
  payoutTypes: string[];
  payoutDetails?: {
    mobileMoney?: string[];
    cashPartner?: string;
    bankName?: string;
    overview?: string;
    payoutCurrency?: string;
  };
  flagUrl?: string;
  active: boolean;
  updatedAt?: string;
};

// Tagged so an admin change to the network map (adding a country, toggling one
// Active/Hidden) refreshes the map, the Send Money widget, the hub and the
// corridor pages on the live site at once, via /api/revalidate
// { tag: 'cms-network' } - instead of waiting out the 60s cache.
export const getCmsNetworkCountries = cache(async (): Promise<CmsNetworkCountry[]> => {
  const countries = await fetchJson<CmsNetworkCountry[]>('/cms/network', { fallback: [], revalidate: 60, tags: ['cms-network'] });
  return countries.length > 0 ? countries : defaultNetworkCountries;
});

// All public (allowlisted) settings in a single request, as a key -> value map.
// Tagged so an admin save can force-refresh this on the live site immediately
// (via /api/revalidate { tag: 'cms-settings' }) instead of waiting out the 60s
// cache - this is what makes the announcement banner and feature toggles
// appear right after saving.
export const getCmsPublicSettings = cache(async (): Promise<Record<string, unknown>> =>
  decodeSettings(await fetchJson<SettingRow[]>('/cms/settings/public', { fallback: [], revalidate: 60, tags: ['cms-settings'] })));

/** One public site setting by key, with a typed fallback. */
export async function getCmsSetting<T>(key: string, fallback: T): Promise<T> {
  return ((await getCmsPublicSettings())[key] ?? fallback) as T;
}

// Build Next.js Metadata from a CMS page, with static fallbacks.
//
// Pass `path` (the page's route, e.g. '/us/privacy') to emit a self-referencing
// canonical URL, so /us/privacy, /us/privacy/ and /us/privacy?utm=... all
// consolidate onto the clean URL. Only `alternates` is set: Next replaces (not
// deep-merges) a page's `openGraph`, so emitting one would drop the layout's.
export function cmsMetadata(
  page: CmsPage | null,
  fallback: { title: string; description?: string; path?: string },
) {
  const title = page?.seoTitle ?? page?.title ?? fallback.title;
  return {
    // Admin-authored titles may omit the brand; every page title carries it.
    title: pageTitle(title),
    description: page?.seoDescription ?? page?.description ?? fallback.description,
    ...(fallback.path ? { alternates: { canonical: `${SITE_URL}${fallback.path}` } } : {}),
  };
}

export type NewsPostSummary = {
  id: string;
  title: string;
  slug: string;
  category: string;
  summary?: string;
  author?: string;
  imageUrl?: string;
  publishedAt?: string;
  createdAt: string;
};

export type NewsPostFull = NewsPostSummary & { body: string };

export const getCmsNewsPosts = cache((category?: string) =>
  fetchJson<NewsPostSummary[]>(`/cms/news${category ? `?category=${category}` : ''}`, { fallback: [], revalidate: 120 }));

export const getCmsNewsPost = cache((slug: string) =>
  fetchJson<NewsPostFull | null>(`/cms/news/${slug}`, { fallback: null, revalidate: 120, missingOk: true }));
