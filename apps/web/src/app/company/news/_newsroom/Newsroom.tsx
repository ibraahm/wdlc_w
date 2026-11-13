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
export function newsroomMetadata(filter: Filter) {
  return pageMetadata(routes.news, filter === 'press'
    ? { title: 'Press Releases', description: 'Official announcements and press releases from World Direct Link, Corp.' }
    : { title: 'Newsroom', description: 'Company news, press releases, community initiatives, and service updates from World Direct Link, Corp.' });
}

function FeaturedStory({ post }: { post: NewsPostSummary }) {
  return (
    <Link
      prefetch={false}
      href={newsPostPath(post.slug)}
      className="group grid overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white transition-shadow hover:shadow-lg md:grid-cols-2"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-[#0f1f3d] md:aspect-auto">
        {post.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.imageUrl} alt={post.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex h-full min-h-[220px] items-center justify-center bg-gradient-to-br from-[#13325f] to-[#0a1c3a] font-display text-2xl text-white/80">
            World Direct Link
          </div>
        )}
      </div>
      <div className="flex flex-col justify-center p-7 md:p-9">
        <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#b8860b]">Featured</span>
        <h2 className="mt-3 font-display text-2xl font-medium leading-tight text-primary-strong md:text-3xl">{post.title}</h2>
        <p className="mt-2 text-xs uppercase tracking-wide text-muted">
          {formatPublishedDate(post.publishedAt)}{post.author ? ` · ${post.author}` : ''}
        </p>
        {post.summary && <p className="mt-4 text-[15px] leading-relaxed text-ink/75 line-clamp-3">{post.summary}</p>}
        <span className="mt-5 inline-flex items-center text-sm font-semibold text-[#13325f] group-hover:underline">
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
    <div className="mx-auto max-w-3xl space-y-12">
      {groupByYear(posts).map(([year, items]) => (
        <div key={year}>
          <div className="mb-4 flex items-center gap-4">
            <span className="font-display text-xl text-primary-strong">{year}</span>
            <span className="h-px flex-1 bg-[#e2e8f0]" />
          </div>
          <ul className="divide-y divide-[#eef2f6] border-y border-[#eef2f6]">
            {items.map((post) => (
              <li key={post.id}>
                <Link
                  prefetch={false}
                  href={newsPostPath(post.slug)}
                  className="group flex flex-col gap-1 py-5 transition-colors hover:bg-[#f8fafc] sm:flex-row sm:items-baseline sm:gap-6"
                >
                  <time className="shrink-0 text-xs uppercase tracking-wide text-muted sm:w-32 sm:pt-0.5">
                    {post.publishedAt ? formatPublishedDate(post.publishedAt) : 'Undated'}
                  </time>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-lg font-medium leading-snug text-primary-strong group-hover:text-[#13325f]">{post.title}</h2>
                    {post.summary && <p className="mt-1 text-sm leading-relaxed text-ink/70 line-clamp-2">{post.summary}</p>}
                  </div>
                  <span className="hidden shrink-0 self-center text-sm font-semibold text-[#13325f] group-hover:underline sm:inline">Read →</span>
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
    <Link
      prefetch={false}
      href={newsPostPath(post.slug)}
      className="group flex flex-col overflow-hidden rounded-xl border border-[#e2e8f0] bg-white transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-[#0f1f3d]">
        {post.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.imageUrl} alt={post.title} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#13325f] to-[#0a1c3a] font-display text-white/70">
            WDL
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11px] uppercase tracking-wide text-muted">{formatPublishedDate(post.publishedAt)}</p>
        <h3 className="mt-1.5 font-display text-lg font-medium leading-snug text-primary-strong">{post.title}</h3>
        {post.summary && <p className="mt-2 text-sm leading-relaxed text-ink/70 line-clamp-3">{post.summary}</p>}
        <span className="mt-4 inline-block text-sm font-semibold text-[#13325f] group-hover:underline">Read more →</span>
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
        <nav aria-label="Filter the newsroom" className="mb-8 flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <Link
              key={f.key}
              href={f.key === 'all' ? routes.news.path : `${routes.news.path}?type=${f.key}`}
              aria-current={filter === f.key ? 'page' : undefined}
              className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
                filter === f.key ? 'border-[#13325f] bg-[#13325f] text-white' : 'border-[#e2e8f0] bg-white text-ink/70 hover:border-[#b8860b]'
              }`}
            >
              {f.label}
            </Link>
          ))}
        </nav>
        {posts.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-[#e2e8f0] bg-white px-6 py-16 text-center">
            <h2 className="font-display text-2xl text-primary-strong">More to come</h2>
            <p className="mt-2 text-muted">
              {filter === 'press' ? 'Official announcements will be posted here.' : 'Company news and updates will be published here.'}
            </p>
          </div>
        ) : filter === 'press' ? (
          <PressList posts={posts} />
        ) : (
          <div className="space-y-10">
            <FeaturedStory post={featured} />
            {rest.length > 0 && (
              <>
                <div className="flex items-center gap-4">
                  <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">More stories</span>
                  <span className="h-px flex-1 bg-[#e2e8f0]" />
                </div>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
