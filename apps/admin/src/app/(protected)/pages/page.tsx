import { load, requireSession } from '@/lib/page';
import { PageHeader } from '@/components/page';
import { Alert } from '@/components/ui/Alert';
import AccessDenied from '@/components/AccessDenied';
import { apiListPages } from '@/features/pages/api';
import PagesManager from '@/features/pages/PagesManager';
import { pageRows } from '@/features/pages/rows';
import { PUBLIC_WEB_URL } from '@/lib/public-env';
import { canOpen, paths } from '@/lib/routes';

export default async function PagesPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.pages)) return <AccessDenied user={user} />;
  const { data, error } = await load(apiListPages);

  return data ? (
    <PagesManager rows={pageRows(data)} head={HEAD} siteUrl={PUBLIC_WEB_URL.replace(/\/+$/, '')} />
  ) : (
    <div className="space-y-6">
      <PageHeader {...HEAD} />
      <Alert tone="danger">{error}</Alert>
    </div>
  );
}

const HEAD = {
  title: 'Pages',
  description: 'Every page of the website. Switch a page on or off, change how it appears in search results, redesign it in the builder, or make a new one.',
};
