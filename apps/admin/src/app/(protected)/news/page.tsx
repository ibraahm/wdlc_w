import { can } from '@/lib/permissions';
import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied } from '@/components/page';
import { apiListNewsPosts } from '@/features/news/api';
import NewsManager from '@/features/news/NewsManager';
import { canOpen, paths } from '@/lib/routes';

export default async function NewsPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.news)) return <AccessDenied user={user} />;
  const { data, error } = await load(apiListNewsPosts);

  return (
    <div className="space-y-6">
      <PageHeader title="News &amp; Press Releases">
        Publish news articles and official press releases. Set category to NEWS or PRESS to control which section they appear in on the public site.
      </PageHeader>
      {data ? <NewsManager posts={data} canDelete={can(user, 'deleteContent')} /> : <ErrorBox>{error}</ErrorBox>}
    </div>
  );
}
