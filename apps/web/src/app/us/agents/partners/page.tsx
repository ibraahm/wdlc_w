import { notFound } from 'next/navigation';
import { getCmsPage, cmsMetadata } from '@/lib/cms';
import { getFeatures } from '@/lib/site-features';
import BlockRenderer from '@/components/BlockRenderer';

// The Partners page exists only as a CMS page (slug "agents/partners"). Until
// the admin switch "Partners page" is on AND the page has content, it is a 404
// and is left out of the menus and the sitemap (see hiddenHrefs). A "coming
// soon" placeholder that search engines can index costs trust with both
// visitors and crawlers, so none is rendered.

async function partnersBlocks() {
  const [features, page] = await Promise.all([getFeatures(), getCmsPage('agents/partners')]);
  if (!features['feature.partnersPage']) return null;
  const blocks = Array.isArray(page?.blocks) ? (page.blocks as { type: string; data: Record<string, unknown> }[]) : [];
  return blocks.length > 0 ? { page, blocks } : null;
}

export async function generateMetadata() {
  const live = await partnersBlocks();
  if (!live) return { title: 'Partners | World Direct Link', robots: { index: false, follow: false } };
  return cmsMetadata(live.page, {
    path: '/us/agents/partners',
    title: 'Partners | World Direct Link',
    description: 'Payout and correspondent partners who deliver funds for World Direct Link customers in destination markets.',
  });
}

export default async function PartnersPage() {
  const live = await partnersBlocks();
  if (!live) notFound();
  return <BlockRenderer blocks={live.blocks} />;
}
