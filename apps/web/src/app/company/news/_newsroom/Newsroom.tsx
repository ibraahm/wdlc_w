import { formatPublishedDate } from '@/lib/format';
import { pageMetadata } from '@/lib/page-metadata';
import { routes, newsPostPath } from '@/lib/routes';
import Link from 'next/link';
import { PageHero, Section } from '@/components/ui';
import { getCmsNewsPosts, type NewsPostSummary } from '@/lib/cms';

// The newsroom, whole or filtered to news or press releases. The filter is a
// query string for visitors (/company/news?type=press); next.config.mjs
// rewrites the two filtered views to view/[filter], so all three are
// prerendered pages rather than rendered for each request.

export type Filter = 'all' | 'news' | 'press';
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'news', label: 'News' },
  { key: 'press', label: 'Press releases' },
];

// Every view's canonical is the newsroom itself: the filtered views list the
// same posts and are not pages of their own.
export const newsroomMetadata = pageMetadata(routes.news, {
  title: 'Newsroom',
  description: 'Stay up to date on World Direct Link news, community initiatives, and service updates.',
});

function StoryMedia({ post, placeholder, lazy }: { post: NewsPostSummary; placeholder: string; lazy?: boolean }) {
  return (
    <div className="story-media">
      {post.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.imageUrl} alt={post.title} loading={lazy ? 'lazy' : undefined} decoding={lazy ? 'async' : undefined} />
      ) : (
        <div>{placeholder}</div>
      )}
    </div>
  );
}

function FeaturedStory({ post }: { post: NewsPostSummary }) {
  return (
    <Link prefetch={false} href={newsPostPath(post.slug)} className="card story story-featured">
      <StoryMedia post={post} placeholder="World Direct Link" />
      <div className="story-text">
        <span className="kicker mb-0">Featured</span>
        <h2>{post.title}</h2>
        <p className="meta">
          {formatPublishedDate(post.publishedAt)}{post.author ? ` · ${post.author}` : ''}
        </p>
        {post.summary && <p className="line-clamp-3 text-ink-2">{post.summary}</p>}
        <span className="card-more">
          Read the full story →
        </span>
      </div>
    </Link>
  );
}

function groupByYear(posts: NewsPostSummary[]) {
  const groups = new Map<string, NewsPostSummary[]>();
  for (const p of posts) {
    const year = p.publishedAt ? new Date(p.publishedAt).getFullYear().toString() : 'Earlier';
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year)!.push(p);
  }
  return Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]));
}

// Press releases read as a dated, year-grouped list (formerly /news/press).
function PressList({ posts }: { posts: NewsPostSummary[] }) {
  return (
    <div className="grid gap-12">
      {groupByYear(posts).map(([year, items]) => (
        <div key={year}>
          <div className="rule-label mb-4">
            <span className="font-display text-2xl text-navy">{year}</span>
          </div>
          <ul className="press-list">
            {items.map((post) => (
              <li key={post.id}>
                <Link prefetch={false} href={newsPostPath(post.slug)} className="press-row">
                  <time className="meta">
                    {post.publishedAt ? formatPublishedDate(post.publishedAt) : 'Undated'}
                  </time>
                  <div className="min-w-0">
                    <h2>{post.title}</h2>
                    {post.summary && <p className="mt-1 line-clamp-2 text-[0.9375rem] text-ink-2">{post.summary}</p>}
                  </div>
                  <span className="card-more mt-0 hidden sm:inline">Read →</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function StoryCard({ post }: { post: NewsPostSummary }) {
  return (
    <Link prefetch={false} href={newsPostPath(post.slug)} className="card story">
      <StoryMedia post={post} placeholder="WDL" lazy />
      <div className="story-text">
        <p className="meta">{formatPublishedDate(post.publishedAt)}</p>
        <h3>{post.title}</h3>
        {post.summary && <p className="line-clamp-3 text-[0.9375rem] text-ink-2">{post.summary}</p>}
        <span className="card-more">Read more →</span>
      </div>
    </Link>
  );
}

export default async function Newsroom({ filter }: { filter: Filter }) {
  const [newsPosts, pressPosts] = await Promise.all([getCmsNewsPosts('NEWS'), getCmsNewsPosts('PRESS')]);

  const byDateDesc = (a: NewsPostSummary, b: NewsPostSummary) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '');
  const posts = filter === 'news' ? newsPosts : filter === 'press' ? pressPosts : [...newsPosts, ...pressPosts].sort(byDateDesc);
  const [featured, ...rest] = posts;

  return (
    <>
      <PageHero
        eyebrow="Newsroom"
        title="News & Updates"
        subtitle="Company news, press releases, community initiatives, and service updates from World Direct Link, Corp."
      />

      <Section>
        <nav aria-label="Filter the newsroom" className="chips mb-8">
          {FILTERS.map((f) => (
            <Link
              key={f.key}
              href={f.key === 'all' ? routes.news.path : `${routes.news.path}?type=${f.key}`}
              aria-current={filter === f.key ? 'page' : undefined}
              className="chip"
            >
              {f.label}
            </Link>
          ))}
        </nav>
        {posts.length === 0 ? (
          <div className="card narrow">
            <h2 className="text-[1.625rem]">More to come</h2>
            <p className="copy mt-2">
              {filter === 'press' ? 'Official announcements will be posted here.' : 'Company news and updates will be published here.'}
            </p>
          </div>
        ) : filter === 'press' ? (
          <PressList posts={posts} />
        ) : (
          <div className="grid gap-10">
            <FeaturedStory post={featured} />
            {rest.length > 0 && (
              <>
                <div className="rule-label">
                  <span className="kicker mb-0">More stories</span>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((post) => <StoryCard key={post.id} post={post} />)}
                </div>
              </>
            )}
          </div>
        )}
      </Section>
    </>
  );
}
