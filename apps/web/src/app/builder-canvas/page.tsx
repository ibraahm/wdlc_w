import type { Metadata } from 'next';
import { builtInPage } from '@wdlc/shared/pages/built-in';
import { modulesFor } from '@wdlc/shared/pages/modules';
import SiteNav from '@/components/SiteNav';
import Footer from '@/components/Footer';
import { ADMIN_ORIGIN } from '@/lib/env';
import { pageTokenValues } from '@/lib/page-tokens';
import { routes, type SiteRoute } from '@/lib/routes';
import { companySite, usSite } from '@/lib/site-variants';
import { ALL_MODULES } from '@/page-modules/registry';
import { moduleNodes } from '@/page-modules/shared';
import Canvas from './Canvas';

// The page builder's live preview. The admin console frames this page and
// posts it the document being edited; Canvas draws that document with the
// site's real header, footer, styles and components. Nothing is read from or
// written to the API here, and the response headers let only the console's
// origin frame it (next.config.mjs).

export const metadata: Metadata = { title: 'Page builder preview', robots: { index: false, follow: false } };

type Query = { site?: string; page?: string };

export default function BuilderCanvasPage({ searchParams }: { searchParams?: Query }) {
  const page = builtInPage(searchParams?.page ?? '');
  const company = (page?.site ?? searchParams?.site) === 'company';
  const site = company ? companySite : usSite;
  const pageKey = page?.key ?? null;
  const route = pageKey ? (routes as Record<string, SiteRoute>)[pageKey] : undefined;

  return (
    <div className={company ? 'site-company' : 'site-us'}>
      {/* The surrounding site, for context only: it is edited in Menus and Settings. */}
      <div className="canvas-chrome" aria-hidden="true"><SiteNav site={site} /></div>
      <main id="main">
        <Canvas
          adminOrigin={ADMIN_ORIGIN}
          values={pageTokenValues(route?.effectiveDate)}
          // Rendered here, on the server, where their data is; the canvas only places them.
          modules={moduleNodes(ALL_MODULES, modulesFor(pageKey).map((m) => m.key), pageKey)}
        />
      </main>
      <div className="canvas-chrome" aria-hidden="true"><Footer site={site} /></div>
    </div>
  );
}
