// What the API says about pages: the public answers the website reads and the
// records the console edits.

import type { PageDocument } from './blocks';

/** Backend paths. */
export const PAGES_API = {
  /** Public: one row per page the console has touched or made. */
  index: '/cms/pages',
  /** Public: the live blocks of the page at ?path=. */
  content: (path: string) => `/cms/pages/content?path=${encodeURIComponent(path)}`,
  /** Public, but only with a signed, short-lived token from the console. */
  preview: (token: string) => `/cms/pages/preview?token=${encodeURIComponent(token)}`,
} as const;

export const PAGE_STATUSES = ['DRAFT', 'PUBLISHED', 'TRASH'] as const;
export type PageStatus = (typeof PAGE_STATUSES)[number];

/** One row of the public index. */
export type PublicPage = {
  path: string;
  /** Set when the row belongs to a page built into the site's code. */
  builtInKey: string | null;
  title: string;
  /** Whether visitors can open the page now. */
  live: boolean;
  /** Whether the page has blocks of its own (a built-in page without them shows its coded design). */
  hasContent: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  noindex: boolean;
  updatedAt: string;
};

export type PublicPageContent = { path: string; title: string; blocks: PageDocument };

export type PagePreview = {
  path: string;
  builtInKey: string | null;
  title: string;
  seoTitle: string | null;
  seoDescription: string | null;
  /** The working copy if there is one, else what is live; null on a built-in page nobody has redesigned. */
  blocks: PageDocument | null;
};

/** A page as the console sees it. */
export type AdminPage = {
  id: string;
  path: string;
  builtInKey: string | null;
  title: string;
  status: PageStatus;
  /** When a published page goes live, if that is in the future. */
  publishAt: string | null;
  publishedAt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  noindex: boolean;
  hasContent: boolean;
  hasDraft: boolean;
  updatedAt: string;
  createdAt: string;
  updatedByName: string | null;
};

export type AdminPageDetail = AdminPage & {
  /** Live blocks; null on a built-in page showing its coded design. */
  content: PageDocument | null;
  /** Saved but unpublished changes. */
  draft: PageDocument | null;
};

export type PageRevision = {
  id: string;
  kind: 'PUBLISH' | 'DRAFT' | 'RESTORE' | 'RESET';
  title: string;
  authorName: string | null;
  createdAt: string;
};

/** How a page's status reads in the console. */
export type PageState = 'live' | 'scheduled' | 'draft' | 'off' | 'trash';

export function pageState(page: { status: PageStatus; publishAt: string | null; builtInKey: string | null }, now = Date.now()): PageState {
  if (page.status === 'TRASH') return 'trash';
  if (page.status === 'DRAFT') return page.builtInKey ? 'off' : 'draft';
  return page.publishAt && new Date(page.publishAt).getTime() > now ? 'scheduled' : 'live';
}

export const SEO_TITLE_MAX = 70;
export const SEO_DESCRIPTION_MAX = 200;
export const PAGE_TITLE_MAX = 120;
