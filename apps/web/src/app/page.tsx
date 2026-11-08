import { getCmsPage } from '@/lib/cms';
import BlockRenderer from '@/components/BlockRenderer';
import { defaultHomeBlocks, mergeHomeStats } from '@/lib/homeBlocks';
import SendMoneyWidget from '@/components/SendMoneyWidget';
import { getCorridors, toWidgetCountries } from '@/lib/corridors';
import { getSendMoneyConfig } from '@/lib/send-money-config';
import { organizationJsonLd, websiteJsonLd } from '@/lib/seo-schema';
import { jsonLdScript } from '@/lib/locations-seo';
import Link from 'next/link';
import { regionCorridors } from '@/lib/regions';
import ProofBar from '@/components/ProofBar';
import { getSocialLinks } from '@/lib/social';
import { getFeatures } from '@/lib/site-features';

const HOME_TITLE = 'Send Money to Somalia, Kenya & East Africa from the USA | World Direct Link';
const HOME_DESCRIPTION =
  'Send money from the USA to Somalia, Kenya, East Africa and worldwide with World Direct Link, a licensed money transmitter (NMLS 1119263) serving families since 1999. Cash pickup, bank deposit and mobile wallet payout at agents near you.';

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
  const [cmsPage, corridors, cfg, social] = await Promise.all([
    getCmsPage('home'),
    getCorridors(),
    getSendMoneyConfig(),
    getSocialLinks(),
  ]);
  const features = await getFeatures();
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

  // Direct links to our key markets right under the hero.
  const keyMarkets = cfg.enabled ? regionCorridors('east-africa', corridors).slice(0, 3) : [];
  const marketStrip = keyMarkets.length > 0 ? (
    <nav aria-label="Popular destinations" className="border-b border-[#e4e9ef] bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-4 sm:gap-3">
        <span className="mr-1 text-xs font-semibold uppercase tracking-[0.16em] text-ink/50">Send money to</span>
        {keyMarkets.map((c) => (
          <Link key={c.slug} href={`/send-money/${c.slug}`} className="rounded-full border border-[#e4e9ef] px-4 py-1.5 text-sm font-semibold text-ink hover:border-primary">
            {c.name}
          </Link>
        ))}
        <Link href="/send-money/east-africa" className="rounded-full border border-[#e4e9ef] px-4 py-1.5 text-sm font-semibold text-ink hover:border-primary">
          East Africa
        </Link>
        <Link href="/send-money" className="px-2 py-1.5 text-sm font-semibold text-primary hover:underline">
          All countries →
        </Link>
      </div>
    </nav>
  ) : undefined;

  return (
    <>
      {/* Site-wide brand entity - one authoritative Organization + WebSite node. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(organizationJsonLd(social.map((l) => l.url))) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(websiteJsonLd()) }} />

      <BlockRenderer blocks={blocks} heroAside={widget} afterHero={<>{marketStrip}<ProofBar home /></>} facts={features['feature.remittanceFacts']} />
    </>
  );
}
