import Link from 'next/link';
import { builtInPage } from '@wdlc/shared/pages/built-in';
import { defaultDocument } from '@wdlc/shared/pages/defaults';
import { readDocument } from '@wdlc/shared/pages/blocks';
import AccessDenied from '@/components/AccessDenied';
import { Alert } from '@/components/ui/Alert';
import { apiGetPage, apiListPages } from '@/features/pages/api';
import PageBuilder from '@/features/pages/builder/PageBuilder';
import { pageRows } from '@/features/pages/rows';
import { load, requireSession } from '@/lib/page';
import { PUBLIC_WEB_URL } from '@/lib/public-env';
import { canOpen, paths } from '@/lib/routes';

export const metadata = { title: 'Page builder' };

export default async function PageBuilderPage({ params }: { params: { id: string } }) {
  const { user } = await requireSession();
  if (!canOpen(user, paths.pages)) return <div className="p-8"><AccessDenied user={user} /></div>;

  const [page, all] = await Promise.all([load(() => apiGetPage(params.id)), load(apiListPages)]);
  if (!page.data || page.data.status === 'TRASH') {
    return (
      <div className="mx-auto max-w-lg space-y-4 p-8">
        <Alert tone="danger">{page.error || 'This page is in the trash. Restore it on the Pages screen to edit it.'}</Alert>
        <Link href={paths.pages} className="btn btn-secondary">← Pages</Link>
      </div>
    );
  }

  const builtIn = page.data.builtInKey ? builtInPage(page.data.builtInKey) ?? null : null;
  const original = builtIn ? defaultDocument(builtIn.key) : null;
  const rows = pageRows(all.data ?? []);
  const stored = page.data.draft ?? page.data.content;

  return (
    <PageBuilder
      page={page.data}
      initialDoc={stored ? readDocument(stored) : original ?? []}
      original={original}
      builtIn={builtIn}
      links={rows.filter((r) => r.state !== 'trash').map((r) => ({ path: r.path, label: r.name }))}
      taken={rows.filter((r) => r.id !== page.data.id).map((r) => r.path)}
      webUrl={PUBLIC_WEB_URL.replace(/\/+$/, '')}
    />
  );
}
