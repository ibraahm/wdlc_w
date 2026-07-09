import { getCmsPage, cmsMetadata } from '@/lib/cms';
import BlockRenderer from '@/components/BlockRenderer';
import { defaultHomeBlocks } from '@/lib/homeBlocks';
import { Section, ButtonSecondary } from '@/components/ui';
// (Section renders the standard page-section + .shell wrapper.)
import SendMoneyWidget from '@/components/SendMoneyWidget';
import { getCorridors, toWidgetCountries } from '@/lib/corridors';
import { getSendMoneyConfig } from '@/lib/send-money-config';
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
  const [cmsPage, corridors, cfg] = await Promise.all([
    getCmsPage('home'),
    getCorridors(),
    getSendMoneyConfig(),
  ]);
  const blocks = hasContent(cmsPage?.blocks) ? cmsPage!.blocks : defaultHomeBlocks;
  const widgetCountries = toWidgetCountries(corridors);
  const showWidget = cfg.enabled && widgetCountries.length > 0;

  return (
    <>
      {/* Site-wide brand entity — one authoritative Organization + WebSite node. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(organizationJsonLd()) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(websiteJsonLd()) }} />

      {/* Transfer widget as the top / first section. */}
      {showWidget && (
        <Section muted>
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_minmax(320px,460px)]">
            <div>
              <div className="eyebrow"><span /><p>Money transfer from the USA</p></div>
              <h1 style={{ marginTop: '12px' }}>Send Money Home</h1>
              <p style={{ marginTop: '16px', color: 'var(--muted)', fontSize: '1.1rem', lineHeight: 1.8, maxWidth: '46ch' }}>
                Choose where you&rsquo;re sending and how your family receives it — cash pickup, bank deposit,
                or mobile wallet. A licensed U.S. money transmitter serving diaspora families since 1999.
              </p>
              <div style={{ marginTop: '24px' }}>
                <ButtonSecondary href="/send-money">See all countries we serve</ButtonSecondary>
              </div>
            </div>
            <div className="lg:justify-self-end">
              <SendMoneyWidget
                countries={widgetCountries}
                transferTime={cfg.transferTime}
                feeNote={cfg.feeNote}
                appComingSoon={cfg.appComingSoon}
              />
            </div>
          </div>
        </Section>
      )}

      <BlockRenderer blocks={blocks} />
    </>
  );
}
