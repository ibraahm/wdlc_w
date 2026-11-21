import type { Metadata } from 'next';
import { absoluteUrl, type SiteRoute } from '@/lib/routes';
import { company } from '@/lib/company';

type OpenGraph = NonNullable<Metadata['openGraph']>;

/** The root layout's title template: the one place the brand suffix is written. */
export const TITLE_TEMPLATE = `%s | ${company.shortName}`;

/**
 * Next replaces (does not deep-merge) a parent's `openGraph` when a page sets
 * its own, so every page's Open Graph block starts from this.
 */
export const OPEN_GRAPH_DEFAULTS = {
  type: 'website',
  siteName: company.legalName,
  images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: `${company.legalName} - licensed money transmitter` }],
} satisfies OpenGraph;

/**
 * A news headline may already
 * name the brand; it is then used whole instead of getting the suffix again.
 */
export const brandedOnce = (title: string): Metadata['title'] =>
  title.includes(company.shortName) ? { absolute: title } : title;

/**
 * Metadata every indexable page carries: title, description, a
 * self-referencing canonical (so /us/privacy, /us/privacy/ and
 * /us/privacy?utm=... consolidate onto the clean URL) and an Open Graph block
 * whose URL is that canonical. og:title, og:description and the Twitter card
 * inherit from the title and description.
 */
export function seoMetadata({ path, title, description, openGraph }: {
  path: string;
  title: Metadata['title'];
  description?: string;
  openGraph?: Record<string, unknown>;
}): Metadata {
  const url = absoluteUrl(path);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { ...OPEN_GRAPH_DEFAULTS, url, ...openGraph } as OpenGraph,
  };
}

/** Metadata for a route in the table. */
export const pageMetadata = (route: SiteRoute, { title, description }: { title: string; description?: string }): Metadata =>
  seoMetadata({ path: route.path, title, description });
