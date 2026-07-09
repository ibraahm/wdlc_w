import { getCmsPage, cmsMetadata, getCmsSetting } from '@/lib/cms';
import BlockRenderer from '@/components/BlockRenderer';
import { defaultHomeBlocks } from '@/lib/homeBlocks';
import { Section, SectionHeading, ButtonPrimary } from '@/components/ui';
import SendMoneyWidget from '@/components/SendMoneyWidget';
import { getCorridors } from '@/lib/corridors';
import { organizationJsonLd, websiteJsonLd } from '@/lib/seo-schema';
import { jsonLdScript } from '@/lib/locations-seo';

export async function generateMetadata() {
  const page = await getCmsPage('home');
  return cmsMetadata(page, {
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
  const [cmsPage, corridors, sendMoneyEnabled] = await Promise.all([
    getCmsPage('home'),
    getCorridors(),
    getCmsSetting<boolean>('sendMoney.enabled', true),
  ]);
  const blocks = hasContent(cmsPage?.blocks) ? cmsPage!.blocks : defaultHomeBlocks;
  const widgetCountries = corridors.map((c) => ({ name: c.name, slug: c.slug, payoutTypes: c.payoutTypes }));

  return (
    <>
      {/* Site-wide brand entity — one authoritative Organization + WebSite node. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(organizationJsonLd()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(websiteJsonLd()) }} />

      <BlockRenderer blocks={blocks} />

      {sendMoneyEnabled && widgetCountries.length > 0 && (
        <Section muted>
          <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_minmax(320px,420px)]">
            <div>
              <SectionHeading
                title="Send money home in minutes"
                subtitle="Choose where you're sending and how your family receives it — cash pickup, bank deposit, or mobile wallet. World Direct Link is a licensed U.S. money transmitter serving diaspora families since 1999."
              />
              <div style={{ marginTop: '8px' }}>
                <ButtonPrimary href="/send-money">See all countries we serve</ButtonPrimary>
              </div>
            </div>
            <div className="lg:justify-self-end">
              <SendMoneyWidget countries={widgetCountries} />
            </div>
          </div>
        </Section>
      )}
    </>
  );
}
