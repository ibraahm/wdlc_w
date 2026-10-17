import { getCmsPage } from '@/lib/cms';
import BlockRenderer from '@/components/BlockRenderer';
import { defaultHomeBlocks, mergeHomeStats } from '@/lib/homeBlocks';
import SendMoneyWidget from '@/components/SendMoneyWidget';
import { getCorridors, toWidgetCountries } from '@/lib/corridors';
import { getSendMoneyConfig } from '@/lib/send-money-config';
import { organizationJsonLd, websiteJsonLd } from '@/lib/seo-schema';
import { jsonLdScript } from '@/lib/locations-seo';

const HOME_TITLE = 'Send Money to Somalia, Kenya & East Africa from the USA | World Direct Link';
const HOME_DESCRIPTION =
  'Send money from the USA to Somalia, Kenya, East Africa and worldwide with World Direct Link, a licensed money transmitter (NMLS 1119263) since 1999. Cash pickup, bank deposit and mobile wallet payout at agents near you.';

// The CMS "home" page is seeded with a generic "Home" title, so only a real SEO
// title or description set in the CMS overrides these.
export async function generateMetadata() {
  const page = await getCmsPage('home');
  const customTitle = page?.seoTitle && !/^home\b/i.test(page.seoTitle) ? page.seoTitle : null;
  return {
    title: customTitle || HOME_TITLE,
    description: page?.seoDescription || HOME_DESCRIPTION,
    alternates: { canonical: '/' },
  };
}

function hasContent(blocks: unknown): boolean {
  if (Array.isArray(blocks)) return blocks.length > 0;
  if (blocks && typeof blocks === 'object' && 'content' in blocks) {
    return Array.isArray((blocks as { content: unknown[] }).content)
      && (blocks as { content: unknown[] }).content.length > 0;
  }
  return false;
}

export default async function HomePage() {
  const [cmsPage, corridors, cfg] = await Promise.all([
    getCmsPage('home'),
    getCorridors(),
    getSendMoneyConfig(),
  ]);
  const blocks = mergeHomeStats(hasContent(cmsPage?.blocks) ? cmsPage!.blocks : defaultHomeBlocks);
  const widgetCountries = toWidgetCountries(corridors);
  const showWidget = cfg.enabled && widgetCountries.length > 0;

  // The transfer widget is rendered into the hero's right column (see
  // BlockRenderer/HomeHeroBlock) so the brand hero and the widget are one
  // combined, responsive first section.
  const widget = showWidget ? (
    <SendMoneyWidget
      countries={widgetCountries}
      transferTime={cfg.transferTime}
      feeNote={cfg.feeNote}
    />
  ) : undefined;

  return (
    <>
      {/* Site-wide brand entity - one authoritative Organization + WebSite node. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(organizationJsonLd()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(websiteJsonLd()) }} />

      <BlockRenderer blocks={blocks} heroAside={widget} />
    </>
  );
}
