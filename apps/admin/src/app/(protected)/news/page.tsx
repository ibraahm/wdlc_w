import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader } from '@/components/page';
import { apiListNewsPosts } from '@/features/news/api';
import NewsManager from '@/features/news/NewsManager';

export default async function NewsPage() {
  await requireSession();
  const { data, error } = await load(apiListNewsPosts);

  return (
    <div className="space-y-6">
      <PageHeader title="News &amp; Press Releases">
        Publish news articles and official press releases. Set category to NEWS or PRESS to control which section they appear in on the public site.
      </PageHeader>
      {data ? <NewsManager posts={data} /> : <ErrorBox>{error}</ErrorBox>}
    </div>
  );
}
