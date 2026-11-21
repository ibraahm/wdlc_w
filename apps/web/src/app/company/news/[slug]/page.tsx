import { formatPublishedDate } from '@/lib/format';
import JsonLd from '@/components/JsonLd';
import { routes, newsPostPath, pressReleasesPath, absoluteUrl } from '@/lib/routes';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Section } from '@/components/ui';
import { company } from '@/lib/company';
import { brandedOnce, seoMetadata } from '@/lib/page-metadata';
import { organizationRef } from '@/lib/seo-schema';
import { getCmsNewsPost, getCmsNewsPosts } from '@/lib/cms';

// Published posts are prerendered and refreshed with their data; a post
// published later is rendered on first request and then cached the same way.
export async function generateStaticParams() {
  return (await getCmsNewsPosts()).map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const post = await getCmsNewsPost(params.slug);
  if (!post) return { title: 'Not Found' };
  return seoMetadata({
    path: newsPostPath(post.slug),
    title: brandedOnce(post.title),
    description: post.summary,
    // Articles get the `article` OG type with a real publish date so social
    // and search previews show it as dated news, not a generic web page.
    openGraph: {
      type: 'article',
      title: post.title,
      publishedTime: post.publishedAt ?? post.createdAt,
      ...(post.author ? { authors: [post.author] } : {}),
      ...(post.imageUrl ? { images: [post.imageUrl] } : {}),
    },
  });
}

export default async function NewsPostPage({ params }: { params: { slug: string } }) {
  const post = await getCmsNewsPost(params.slug);
  if (!post) notFound();

  const isPress = post.category === 'PRESS';
  const backHref = isPress ? pressReleasesPath : routes.news.path;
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
    author: post.author ? { '@type': 'Person', name: post.author } : organizationRef,
    publisher: organizationRef,
  };

  return (
    <article>
      <JsonLd data={articleJsonLd} />
      <header className="page-hero">
        <div className="shell">
          <div className="narrow">
            <Link href={backHref} className="link text-[0.9375rem]">
              ← {backLabel}
            </Link>
            <p className="kicker mt-6">
              {isPress ? 'Press Release' : 'News'}
            </p>
            <h1 className="max-w-none text-[clamp(2rem,4vw,2.75rem)]">
              {post.title}
            </h1>
            <p className="meta mt-4">
              {formatPublishedDate(post.publishedAt)}{post.author ? ` · ${post.author}` : ''}
            </p>
            {post.summary && (
              <p className="pull mt-5">
                {post.summary}
              </p>
            )}
          </div>
        </div>
      </header>

      <Section>
        <div className="narrow">
          {post.imageUrl && (
            // Fixed aspect-ratio box reserves the image's space before it
            // loads, so the article body does not jump (CLS). Above the
            // fold, so it is deliberately not lazy-loaded.
            <div className="mb-10 aspect-[16/9] w-full overflow-hidden rounded bg-navy">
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
            <p className="meta">No content available.</p>
          )}

          <div className="mt-12 border-t border-line pt-6">
            {isPress && (
              <p className="copy mb-4 text-[0.9375rem]">
                Media inquiries:{' '}
                <a href={`mailto:${company.email}`}>{company.email}</a>
              </p>
            )}
            <Link href={backHref} className="link text-[0.9375rem]">
              ← Back to {backLabel}
            </Link>
          </div>
        </div>
      </Section>
    </article>
  );
}
