import { cache } from 'react';
import { defaultNetworkCountries } from './networkDefaults';

const API = process.env.API_URL || 'http://localhost:4000/api';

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
export const getCmsPage = cache(async (slug: string): Promise<CmsPage | null> => {
  try {
    const res = await fetch(`${API}/cms/pages/published/${slug}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
});

// Nav is fetched once per layout render and cached at the ISR level.
export const getCmsNav = cache(async (): Promise<CmsNavItem[] | null> => {
  try {
    const res = await fetch(`${API}/cms/nav`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const items: CmsNavItem[] = await res.json();
    return items.filter((i) => i.location === 'HEADER' && i.visible);
  } catch {
    return null;
  }
});

// Top utility-bar nav (always-visible links above the primary menu).
export const getCmsUtilityNav = cache(async (): Promise<CmsNavItem[] | null> => {
  try {
    const res = await fetch(`${API}/cms/nav`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const items: CmsNavItem[] = await res.json();
    return items.filter((i) => i.location === 'UTILITY' && i.visible);
  } catch {
    return null;
  }
});

// Footer link columns, grouped by each item's `column`. Returns null when no
// CMS footer items exist so the caller can fall back to its static defaults.
export const getCmsFooterNav = cache(async (): Promise<CmsFooterColumn[] | null> => {
  try {
    const res = await fetch(`${API}/cms/nav?location=FOOTER`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    const items: CmsNavItem[] = await res.json();
    const footer = items.filter((i) => i.location === 'FOOTER' && i.visible);
    if (footer.length === 0) return null;

    const cols: CmsFooterColumn[] = [];
    for (const item of footer.sort((a, b) => a.order - b.order)) {
      const title = item.column?.trim() || 'More';
      let col = cols.find((c) => c.title === title);
      if (!col) {
        col = { title, links: [] };
        cols.push(col);
      }
      col.links.push({ label: item.label, href: item.href });
    }
    return cols;
  } catch {
    return null;
  }
});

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

// Fetch a single published, CMS-built form by slug.
export const getCmsForm = cache(async (slug: string): Promise<CmsForm | null> => {
  try {
    const res = await fetch(`${API}/cms/forms/${slug}`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
});

export type CmsPartner = {
  id: string;
  name: string;
  type: string;
  description?: string;
  website?: string;
  logoUrl?: string;
  region?: string;
  featured: boolean;
  active: boolean;
  order: number;
};

export type CmsNetworkCountry = {
  id: string;
  name: string;
  payoutTypes: string[];
  payoutDetails?: {
    mobileMoney?: string[];
    cashPartner?: string;
    bankName?: string;
  };
  flagUrl?: string;
  active: boolean;
};

export const getCmsNetworkCountries = cache(async (): Promise<CmsNetworkCountry[]> => {
  try {
    // Tagged so an admin change to the network map (adding a country, toggling
    // one Active/Hidden) refreshes the map, the Send Money widget, the hub and
    // the corridor pages on the live site at once, via /api/revalidate
    // { tag: 'cms-network' } - instead of waiting out the 60s cache.
    const res = await fetch(`${API}/cms/network`, { next: { revalidate: 60, tags: ['cms-network'] } });
    if (!res.ok) return defaultNetworkCountries;
    const countries: CmsNetworkCountry[] = await res.json();
    return countries.length > 0 ? countries : defaultNetworkCountries;
  } catch {
    return defaultNetworkCountries;
  }
});

export const getCmsPartners = cache(async (): Promise<CmsPartner[]> => {
  try {
    const res = await fetch(`${API}/cms/partners`, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
});

// Fetch all public (allowlisted) settings in a single request. The backend
// returns rows as { key, value } where value is a serialized JSON string, so
// each value is parsed here into a key → value map. Cached per render.
export const getCmsPublicSettings = cache(async (): Promise<Record<string, unknown>> => {
  try {
    // Tagged so an admin save can force-refresh this on the live site
    // immediately (via /api/revalidate { tag: 'cms-settings' }) instead of
    // waiting out the 60s cache - this is what makes the announcement banner
    // and feature toggles appear right after saving.
    const res = await fetch(`${API}/cms/settings/public`, { next: { revalidate: 60, tags: ['cms-settings'] } });
    if (!res.ok) return {};
    const rows = (await res.json()) as { key: string; value: string }[];
    const map: Record<string, unknown> = {};
    for (const row of rows) {
      try {
        map[row.key] = JSON.parse(row.value);
      } catch {
        map[row.key] = row.value;
      }
    }
    return map;
  } catch {
    return {};
  }
});

// Read a single public site setting (parsed JSON) by key, with a typed
// fallback. Backed by the batched public-settings fetch above, so multiple
// reads in one render share a single backend request.
export const getCmsSetting = cache(async <T,>(key: string, fallback: T): Promise<T> => {
  try {
    const settings = await getCmsPublicSettings();
    const value = settings[key];
    return (value ?? fallback) as T;
  } catch {
    return fallback;
  }
});

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://worlddirectlink.com';

// The root layout applies a title template ("%s | World Direct Link") to every
// page title. Many page titles (and admin-authored CMS seoTitles) already end
// in the brand, which rendered as "Page | World Direct Link | World Direct Link"
// on every page. If the brand is already present, opt out of the template so
// it appears exactly once; otherwise let the template add it.
export function pageTitle(raw: string): string | { absolute: string } {
  return /\|\s*World Direct Link/i.test(raw) ? { absolute: raw } : raw;
}

// Build Next.js Metadata from a CMS page, with static fallbacks.
//
// Pass `path` (the page's route, e.g. '/us/privacy') to emit a self-referencing
// canonical URL. Without one, crawlers must guess which of /privacy,
// /privacy/, /privacy?utm=... is the real page; with it, every variant
// consolidates onto the clean URL.
export function cmsMetadata(
  page: CmsPage | null,
  fallback: { title: string; description?: string; path?: string },
) {
  const title = page?.seoTitle ?? page?.title ?? fallback.title;
  const description = page?.seoDescription ?? page?.description ?? fallback.description;
  // Only `alternates` is set here: Next replaces (not deep-merges) a page's
  // `openGraph` object, so emitting one would drop the layout's siteName/type.
  return {
    title: pageTitle(title),
    description,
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

export const getCmsNewsPosts = cache(async (category?: string): Promise<NewsPostSummary[]> => {
  try {
    const qs = category ? `?category=${category}` : '';
    const res = await fetch(`${API}/cms/news${qs}`, { next: { revalidate: 120 } });
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
});

export const getCmsNewsPost = cache(async (slug: string): Promise<NewsPostFull | null> => {
  try {
    const res = await fetch(`${API}/cms/news/${slug}`, { next: { revalidate: 120 } });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
});
