import Link from 'next/link';
import { PageHero, Section, SectionHeading, FactTable, Steps, ButtonOnDark, CtaBand } from '@/components/ui';
import { activeJurisdictionCount, company } from '@/lib/site';
import { getCmsPage, getCmsNetworkCountries, cmsMetadata } from '@/lib/cms';
import BlockRenderer from '@/components/BlockRenderer';
import NetworkMap from '@/components/NetworkMap';

export async function generateMetadata() {
  const page = await getCmsPage('about');
  return cmsMetadata(page, {
    title: 'About Us | World Direct Link',
    description: 'World Direct Link is a licensed U.S. money transmitter (NMLS 1119263) helping families send money to the people they love since 1999.',
  });
}

export default async function AboutPage() {
  const [cmsPage, networkCountries] = await Promise.all([
    getCmsPage('about'),
    getCmsNetworkCountries(),
  ]);
  const cmsBlocks = Array.isArray(cmsPage?.blocks) && cmsPage.blocks.length > 0
    ? cmsPage.blocks as { type: string; data: Record<string, unknown> }[]
    : null;

  if (cmsBlocks) {
    return <BlockRenderer blocks={cmsBlocks} />;
  }

  return (
    <>
      <PageHero
        eyebrow="About Us"
        title="About World Direct Link"
        subtitle="Connecting communities with the people they love since 1999."
      />

      {/* Who we are */}
      <Section>
        <div className="max-w-3xl space-y-6 text-lg text-gray-700 leading-relaxed">
          <p>
            World Direct Link is a licensed U.S. money transmitter that has helped families send money to
            the people they love since 1999.
          </p>
          <p>
            Customers send in person, in U.S. dollars, at our network of authorized agent locations, and
            funds are paid out through our correspondent partners. Each agent is vetted, trained, and held
            to our compliance standards to protect every sender and receiver.
          </p>
        </div>
      </Section>

      {/* Mission - a company statement, not a notice box */}
      <Section muted>
        <figure className="max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">Our mission</p>
          <blockquote
            className="mt-4 border-l-2 border-gold pl-6 text-2xl leading-snug text-navy md:text-3xl"
            style={{ fontFamily: 'var(--display)' }}
          >
            To provide reliable money transfer services to families who support their loved ones, and to
            reach places where traditional financial institutions do not.
          </blockquote>
        </figure>
      </Section>

      {/* At a glance - the single place for company facts */}
      <Section>
        <SectionHeading title="At a glance" />
        <FactTable
          rows={[
            { label: 'Legal name', value: company.legalName },
            { label: 'Formerly', value: 'North American Money Transfer, Inc. (renamed February 14, 2018)' },
            { label: 'Incorporated', value: `${company.foundedDisplay} · ${company.foundedState}` },
            { label: 'Structure', value: 'Privately held corporation' },
            { label: 'Primary service', value: 'Money transmission' },
            { label: 'Registration', value: `FinCEN-registered Money Services Business · NMLS ID ${company.nmls}` },
            {
              label: 'Licenses',
              value: (
                <>
                  Licensed in {activeJurisdictionCount} U.S. jurisdictions ·{' '}
                  <Link href="/licenses" className="font-medium text-primary hover:underline">View licenses →</Link>
                </>
              ),
            },
            { label: 'Headquarters', value: `${company.address.line1}, ${company.address.city}, ${company.address.state} ${company.address.zip}` },
            { label: 'Toll-free', value: company.tollFree },
            { label: 'General email', value: company.emails.general },
          ]}
        />
      </Section>

      {/* Payout network */}
      <Section muted>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <SectionHeading title="Our payout network" subtitle="Select a country to see how funds can be received there." />
          <Link href="/send-money" className="mb-8 text-sm font-semibold text-primary hover:underline">See all countries →</Link>
        </div>
        <NetworkMap countries={networkCountries} focus="africa" height={440} />
      </Section>

      {/* How money moves */}
      <Section>
        <SectionHeading title="How money moves" />
        <div className="max-w-2xl">
          <Steps
            items={[
              { title: 'You send.', body: 'Visit an authorized World Direct Link agent and place your transfer in person.' },
              { title: 'We route.', body: 'Your transfer is processed and routed through our correspondent network.' },
              { title: 'They receive.', body: 'Your recipient collects funds via the available payout method at the destination.' },
            ]}
          />
        </div>
      </Section>

      <CtaBand heading="Ready to send money?">
        <ButtonOnDark href="/find-an-agent">Find an Agent</ButtonOnDark>
        <Link
          href="/send-money"
          className="inline-flex items-center justify-center px-6 py-3 rounded-md border border-white/50 text-white font-semibold hover:bg-white/10 transition-colors"
        >
          Send Money
        </Link>
      </CtaBand>
    </>
  );
}
