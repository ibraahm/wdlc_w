import { load, requireSession } from '@/lib/page';
import { PageHeader } from '@/components/page';
import { Alert } from '@/components/ui/Alert';
import AccessDenied from '@/components/AccessDenied';
import { apiListNewsPosts } from '@/features/news/api';
import NewsManager from '@/features/news/NewsManager';
import { canOpen, paths } from '@/lib/routes';

export default async function NewsPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.news)) return <AccessDenied user={user} />;
  const { data, error } = await load(apiListNewsPosts);

  return data ? (
    <NewsManager posts={data} head={HEAD} />
  ) : (
    <div className="space-y-6">
      <PageHeader {...HEAD} />
      <Alert tone="danger">{error}</Alert>
    </div>
  );
}

const HEAD = {
  title: 'News & Press Releases',
  description: 'Publish news articles and official press releases. The category (News or Press Release) controls which section a post appears in on the public site.',
};
