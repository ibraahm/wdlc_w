import { routes, newsPostPath, absoluteUrl, SITE_URL } from '@/lib/routes';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Section } from '@/components/ui';
import { company, pageTitle } from '@/lib/site';
import { getCmsNewsPost } from '@/lib/cms';
import { jsonLdScript } from '@/lib/locations-seo';

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const post = await getCmsNewsPost(params.slug);
  if (!post) return { title: pageTitle('Not Found | World Direct Link') };
  const url = absoluteUrl(newsPostPath(post.slug));
  return {
    title: pageTitle(`${post.title} | World Direct Link`),
    description: post.summary,
    alternates: { canonical: url },
    // Articles get the `article` OG type with a real publish date so social
    // and search previews show it as dated news, not a generic web page.
    openGraph: {
      type: 'article',
      url,
      title: post.title,
      description: post.summary,
      publishedTime: post.publishedAt ?? post.createdAt,
      ...(post.author ? { authors: [post.author] } : {}),
      ...(post.imageUrl ? { images: [post.imageUrl] } : {}),
    },
  };
}

function fmtDate(value?: string) {
  return value
    ? new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';
}

export default async function NewsPostPage({ params }: { params: { slug: string } }) {
  const post = await getCmsNewsPost(params.slug);
  if (!post) notFound();

  const isPress = post.category === 'PRESS';
  const backHref = isPress ? `${routes.news.path}?type=press` : routes.news.path;
  const backLabel = isPress ? 'Press Releases' : 'Newsroom';
  const url = absoluteUrl(newsPostPath(post.slug));

  // NewsArticle structured data, built only from the post's real fields. No
  // dateModified: the CMS does not track one, so none is claimed.
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: post.title,
    ...(post.summary ? { description: post.summary } : {}),
    datePublished: post.publishedAt ?? post.createdAt,
    mainEntityOfPage: url,
    url,
    ...(post.imageUrl ? { image: [post.imageUrl] } : {}),
    author: post.author
      ? { '@type': 'Person', name: post.author }
      : { '@type': 'Organization', name: company.legalName },
    publisher: {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: company.legalName,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/opengraph-image` },
    },
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(articleJsonLd) }} />
      {/* Editorial header */}
      <header className="border-b border-[#e2e8f0] bg-[#f8fafc]">
        <div className="mx-auto max-w-3xl px-4 py-12 md:py-16">
          <Link href={backHref} className="text-sm font-semibold text-[#13325f] hover:underline">
            ← {backLabel}
          </Link>
          <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.18em] text-[#b8860b]">
            {isPress ? 'Press Release' : 'News'}
          </p>
          <h1 className="mt-3 font-display text-3xl font-medium leading-tight text-primary-strong md:text-4xl">
            {post.title}
          </h1>
          <p className="mt-4 text-sm text-muted">
            {fmtDate(post.publishedAt)}{post.author ? ` · ${post.author}` : ''}
          </p>
          {post.summary && (
            <p className="mt-5 border-l-2 border-[#b8860b] pl-4 font-display text-lg italic leading-relaxed text-ink/80">
              {post.summary}
            </p>
          )}
        </div>
      </header>

      <Section>
        <div className="mx-auto max-w-3xl">
          {post.imageUrl && (
            // Fixed aspect-ratio box reserves the image's space before it
            // loads, so the article body does not jump (CLS). Above the
            // fold, so it is deliberately not lazy-loaded.
            <div className="mb-10 aspect-[16/9] w-full overflow-hidden rounded-2xl bg-[#0f1f3d]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={post.imageUrl} alt={post.title} decoding="async" className="h-full w-full object-cover" />
            </div>
          )}

          {post.body ? (
            <div
              className="article-body"
              dangerouslySetInnerHTML={{ __html: post.body }}
            />
          ) : (
            <p className="italic text-muted">No content available.</p>
          )}

          {/* Footer */}
          <div className="mt-12 border-t border-[#e2e8f0] pt-6">
            {isPress && (
              <p className="mb-4 text-sm text-ink/70">
                Media inquiries:{' '}
                <a href={`mailto:${company.email}`} className="font-semibold text-[#13325f] underline">{company.email}</a>
              </p>
            )}
            <Link href={backHref} className="text-sm font-semibold text-[#13325f] hover:underline">
              ← Back to {backLabel}
            </Link>
          </div>
        </div>
      </Section>
    </article>
  );
}
