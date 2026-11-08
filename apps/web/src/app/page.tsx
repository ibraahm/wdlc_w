import { getCmsPage, cmsMetadata } from '@/lib/cms';
import BlockRenderer from '@/components/BlockRenderer';
import { defaultHomeBlocks } from '@/lib/homeBlocks';
import SendMoneyWidget from '@/components/SendMoneyWidget';
import { getCorridors, toWidgetCountries } from '@/lib/corridors';
import { getSendMoneyConfig } from '@/lib/send-money-config';
import { organizationJsonLd, websiteJsonLd } from '@/lib/seo-schema';
import { jsonLdScript } from '@/lib/locations-seo';

export async function generateMetadata() {
  const page = await getCmsPage('home');
  return cmsMetadata(page, {
    path: '/',
    title: 'World Direct Link | Licensed Money Transmitter Since 1999',
    description: 'Fast, affordable, and reliable money transfers for immigrant, refugee, and diaspora families. Serving communities since 1999.',
  });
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
  const blocks = hasContent(cmsPage?.blocks) ? cmsPage!.blocks : defaultHomeBlocks;
  const widgetCountries = toWidgetCountries(corridors);
  const showWidget = cfg.enabled && widgetCountries.length > 0;

  // The transfer widget is rendered into the hero's right column (see
  // BlockRenderer/HomeHeroBlock) so the brand hero and the widget are one
  // combined, responsive first section.
  const widget = showWidget ? (
    <SendMoneyWidget
      countries={widgetCountries}
      presetSlug="djibouti"
      transferTime={cfg.transferTime}
      feeNote={cfg.feeNote}
      appComingSoon={cfg.appComingSoon}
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
