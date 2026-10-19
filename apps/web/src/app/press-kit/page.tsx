import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero, Section, SectionHeading, FactTable, CtaBand, ButtonOnDark } from '@/components/ui';
import ProofBar from '@/components/ProofBar';
import CopyBlock from '@/components/CopyBlock';
import { company, activeJurisdictionCount, NMLS_RECORD_URL } from '@/lib/site';
import { SITE_URL, jsonLdScript } from '@/lib/locations-seo';
import { breadcrumbJsonLd } from '@/lib/seo-schema';
import { getCorridors } from '@/lib/corridors';
import { regionCorridors } from '@/lib/regions';
import { notFound } from 'next/navigation';
import { getFeatures } from '@/lib/site-features';

// Approved company facts and wording for reporters, partners and banks. Every
// fact comes from site.ts or the live network map - nothing is typed twice.
export const metadata: Metadata = {
  title: 'Press Kit | World Direct Link',
  description: `Approved company description, fact sheet and brand basics for World Direct Link, Corp. (NMLS ${company.nmls}), a licensed U.S. money transmitter since 1999.`,
  alternates: { canonical: `${SITE_URL}/press-kit` },
};

const BRAND_COLORS = [
  { name: 'Navy', hex: '#0B1F3A' },
  { name: 'Gold', hex: '#C8960C' },
  { name: 'Ivory', hex: '#FAFAF7' },
];

export default async function PressKitPage() {
  const features = await getFeatures();
  if (!features['feature.pressKit']) notFound();
  const corridors = await getCorridors();
  const featured = regionCorridors('east-africa', corridors).slice(0, 4).map((c) => c.name);
  const destinations = featured.length
    ? `${featured.join(', ')} and ${corridors.length > featured.length ? 'other countries' : 'more'}`
    : 'East Africa and other countries';

  const shortBoilerplate = `${company.legalName} is a licensed U.S. money transmitter (NMLS ${company.nmls}) that has helped customers send money to their families since 1999.`;
  const boilerplate =
    `${company.legalName} is a state-licensed money transmitter and FinCEN-registered Money Services Business (NMLS ID ${company.nmls}), headquartered in ${company.address.city}, Georgia. ` +
    `Founded in 1999, the company helps customers in the United States send money to their families in ${destinations} through authorized agent locations and established payout partners. ` +
    `Learn more at worlddirectlink.com.`;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Press Kit', path: '/press-kit' },
      ])) }} />
      <PageHero
        eyebrow="Media"
        title="Press Kit"
        subtitle="Approved facts and wording for reporters, partners and banks."
      />
      <ProofBar />

      <Section>
        <SectionHeading title="About World Direct Link" subtitle="Please use this wording when describing the company." />
        <div className="grid gap-6 lg:grid-cols-2">
          <CopyBlock label="Company description" text={boilerplate} />
          <CopyBlock label="One-line description" text={shortBoilerplate} />
        </div>
      </Section>

      <Section muted>
        <SectionHeading title="Fact sheet" />
        <div style={{ maxWidth: '760px' }}>
          <FactTable
            rows={[
              { label: 'Legal name', value: company.legalName },
              { label: 'Founded', value: `${company.foundedDisplay}, ${company.foundedState}` },
              ...(features['feature.pressKitFormerName'] ? [{ label: 'Former name', value: 'North American Money Transfer, Inc. (renamed in 2018)' }] : []),
              { label: 'Headquarters', value: `${company.address.line1}, ${company.address.city}, ${company.address.state} ${company.address.zip}` },
              { label: 'NMLS ID', value: <a href={NMLS_RECORD_URL} target="_blank" rel="noopener noreferrer" className="underline">{company.nmls}</a> },
              { label: 'Licensing', value: <>State-licensed money transmitter in {activeJurisdictionCount} U.S. jurisdictions (<Link href="/licenses" className="underline">see licenses</Link>)</> },
              { label: 'Federal registration', value: 'FinCEN-registered Money Services Business' },
              { label: 'Service', value: 'Money transmission through authorized agent locations, paid out by cash pickup, mobile wallet or bank deposit' },
              { label: 'Destinations', value: <><Link href="/send-money" className="underline">{corridors.length || 'Multiple'} countries</Link>, with a focus on East Africa</> },
            ]}
          />
        </div>
      </Section>

      <Section>
        <SectionHeading title="Brand basics" />
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="space-y-4 text-gray-700 leading-relaxed">
            <p><strong>Name.</strong> “{company.legalName}” on first mention, then “{company.shortName}”. Please don’t shorten it to initials in published copy.</p>
            <p><strong>Brand line.</strong> “{company.tagline}”.</p>
            <p><strong>Describing our customers.</strong> We serve customers and their families. Please describe the people we serve as customers, not by nationality or background.</p>
            <p><strong>Logo files.</strong> Available on request from our media contact below.</p>
          </div>
          <div className="flex flex-wrap gap-4">
            {BRAND_COLORS.map((c) => (
              <div key={c.hex} className="w-36 overflow-hidden rounded-xl border border-[#e4e9ef] bg-white">
                <div style={{ background: c.hex, height: 72 }} />
                <div className="p-3 text-sm">
                  <p className="font-semibold text-ink">{c.name}</p>
                  <p className="font-mono text-xs text-gray-500">{c.hex}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      <Section muted>
        <SectionHeading title="Media contact" />
        <p className="text-lg text-gray-700">
          Email <a href={`mailto:${company.email}`} className="font-semibold text-primary underline">{company.email}</a>{' '}
          with “Media” in the subject line, or call <a href={`tel:${company.phone}`} className="font-semibold text-primary underline">{company.phone}</a>.
        </p>
      </Section>

      <CtaBand heading="Latest announcements" subtext="Press releases and company news from World Direct Link.">
        <ButtonOnDark href="/news?type=press">Press releases</ButtonOnDark>
        <ButtonOnDark href="/news">Newsroom</ButtonOnDark>
      </CtaBand>
    </>
  );
}
