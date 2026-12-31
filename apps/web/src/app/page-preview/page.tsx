import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { documentModules, readDocument } from '@wdlc/shared/pages/blocks';
import { defaultDocument } from '@wdlc/shared/pages/defaults';
import { siteOfPath } from '@wdlc/shared/pages/paths';
import Blocks from '@/components/blocks/Blocks';
import SiteNav from '@/components/SiteNav';
import Footer from '@/components/Footer';
import { pageTokenValues } from '@/lib/page-tokens';
import { getPagePreview } from '@/lib/pages';
import { routes, type SiteRoute } from '@/lib/routes';
import { companySite, usSite } from '@/lib/site-variants';
import { ALL_MODULES } from '@/page-modules/registry';
import { moduleNodes } from '@/page-modules/shared';

// A page as its editor left it - saved changes that are not published yet, or
// a page that is not on the site at all - for whoever holds the link the
// console made. The token in the link is checked by the API and lasts an hour.

export const metadata: Metadata = { title: 'Preview', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PagePreview({ searchParams }: { searchParams?: { token?: string } }) {
  const preview = searchParams?.token ? await getPagePreview(searchParams.token) : null;
  if (!preview) notFound();

  const pageKey = preview.builtInKey;
  const blocks = preview.blocks ? readDocument(preview.blocks) : defaultDocument(pageKey ?? '');
  const route = pageKey ? (routes as Record<string, SiteRoute>)[pageKey] : undefined;
  const company = siteOfPath(preview.path) === 'company';
  const site = company ? companySite : usSite;

  return (
    <div className={company ? 'site-company' : 'site-us'}>
      <p className="preview-bar" role="status">
        Preview of <strong>{preview.title}</strong> ({preview.path}). Visitors do not see this until it is published.
      </p>
      <SiteNav site={site} />
      <main id="main">
        <Blocks blocks={blocks} values={pageTokenValues(route?.effectiveDate)} modules={moduleNodes(ALL_MODULES, documentModules(blocks), pageKey)} />
      </main>
      <Footer site={site} />
    </div>
  );
}
