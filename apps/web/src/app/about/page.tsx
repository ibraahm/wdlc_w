import Link from 'next/link';
import {
  PageHero,
  Section,
  SectionHeading,
  StatStrip,
  FactTable,
  Steps,
  Callout,
  ButtonPrimary,
  ButtonOnDark,
  CtaBand,
} from '@/components/ui';
import { activeJurisdictionCount, company } from '@/lib/site';
import { getCmsPage, getCmsNetworkCountries, cmsMetadata } from '@/lib/cms';
import BlockRenderer from '@/components/BlockRenderer';
import NetworkMap from '@/components/NetworkMap';

export async function generateMetadata() {
  const page = await getCmsPage('about');
  return cmsMetadata(page, {
    title: 'About Us | World Direct Link',
    description: 'World Direct Link is a licensed money transmitter connecting immigrant, refugee, and diaspora communities with their families since 1999.',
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
      >
        <ButtonOnDark href="/find-an-agent">Find an Agent</ButtonOnDark>
        <Link
          href="/send-money"
          className="inline-flex items-center justify-center px-6 py-3 rounded-md border border-white/40 text-white font-semibold hover:bg-white/10 transition-colors"
        >
          Send Money
        </Link>
      </PageHero>

      {/* Who we are */}
      <Section>
        <div className="max-w-3xl space-y-6 text-lg text-gray-700 leading-relaxed">
          <p>
            World Direct Link, Corp. is a privately held, for-profit corporation
            organized under the laws of the State of Georgia on November 2, 1999, to
            operate an international money transfer business. The company was
            previously named North American Money Transfer, Inc. and adopted its
            current name, World Direct Link, Corp., effective February 14, 2018.
          </p>
          <p>
            We are family-founded and have never taken outside investment - every decision is made with
            the customer in mind, not a quarterly report. We specialize in serving immigrant, refugee, and
            diaspora communities across the United States, providing fast, reliable, and affordable money
            transfer services to destinations in Africa, the Caribbean, and beyond.
          </p>
          <p>
            We are a principal money transmitter and a registered Money Services
            Business (MSB) with the U.S. Department of the Treasury&apos;s Financial
            Crimes Enforcement Network (FinCEN). Our services are offered exclusively
            in U.S. dollars through our authorized delegate network, with payouts
            delivered through our trusted foreign correspondent network. Each delegate is vetted,
            trained, and held to our compliance standards to protect every sender and receiver.
          </p>
        </div>

        <div className="mt-10">
          <StatStrip
            stats={[
              { value: `Licensed in ${activeJurisdictionCount} U.S. jurisdictions`, label: 'Money transmitter' },
              { value: 'Since 1999', label: 'Serving diaspora families' },
              { value: 'Trusted', label: 'Correspondent network' },
            ]}
          />
        </div>
      </Section>

      {/* At a glance */}
      <Section muted>
        <SectionHeading title="At a glance" />
        <FactTable
          rows={[
            { label: 'Legal name', value: company.legalName },
            { label: 'Founded', value: `${company.foundedDisplay} · ${company.foundedState}` },
            { label: 'Ownership', value: 'Privately held - no outside investment' },
            { label: 'Registration', value: `FinCEN-registered MSB · NMLS ID ${company.nmls}` },
            { label: 'Primary service', value: 'International money remittance (USD)' },
            { label: 'Headquarters', value: `${company.address.line1}, ${company.address.city}, ${company.address.state} ${company.address.zip}` },
            { label: 'Toll-free', value: company.tollFree },
            { label: 'General email', value: company.emails.general },
          ]}
        />
      </Section>

      {/* Mission */}
      <Section>
        <SectionHeading title="Our mission" />
        <Callout variant="info">
          We are dedicated to providing fast, affordable, and reliable money transfer
          services to immigrants, refugees, and diaspora communities who support their
          families and loved ones. Through our correspondent network, we reach regions
          where traditional financial institutions do not operate. Our success is
          measured by clients choosing us for our price, service, and expertise.
        </Callout>
      </Section>

      {/* Formerly /about/company (now redirected here, to #company). */}
      <Section muted>
        <div id="company" className="scroll-mt-28" />
        <SectionHeading title="What being private means for you" />
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { heading: 'No outside investors', body: 'Our margins go back into better service, lower fees, and compliance - not dividends or venture returns.' },
            { heading: 'Direct accountability', body: 'When you have a problem, you reach a real person who has authority to fix it - not a call-center script.' },
            { heading: 'Long-term thinking', body: 'We have served the same communities for over 25 years. Our incentive is your loyalty, not short-term growth.' },
          ].map(({ heading, body }) => (
            <div key={heading} className="rounded-xl border border-[#d9e0e8] bg-white p-6">
              <h3 className="mb-2 text-base font-bold text-primary-strong">{heading}</h3>
              <p className="text-sm leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Global payout network map */}
      <Section>
        <SectionHeading title="Global Payout Network" subtitle="Explore the countries where your family can receive funds through our correspondent network." />
        <NetworkMap countries={networkCountries} />
      </Section>

      {/* Network */}
      <Section muted>
        <SectionHeading title="How money moves" />
        <p className="max-w-3xl text-lg text-gray-700 leading-relaxed mb-8">
          World Direct Link delivers funds through a vetted foreign correspondent
          network, enabling reliable delivery to regions around the world -
          including areas where conventional banking is limited. Our correspondents
          undergo annual due diligence and ongoing risk-based monitoring to protect
          every transaction.
        </p>
        <div className="max-w-2xl">
          <Steps
            items={[
              { title: 'You send.', body: 'Visit an authorized World Direct Link agent and place your transfer in person.' },
              { title: 'We route.', body: 'Your transfer is screened, processed, and routed through our correspondent network.' },
              { title: 'They receive.', body: 'Your recipient collects funds via the available payout method at the destination.' },
            ]}
          />
        </div>
      </Section>

      {/* Licenses & regulatory disclosures live on their own page (/licenses). */}
      <Section muted>
        <SectionHeading title="Licenses & Regulatory Disclosures" />
        <p className="max-w-3xl text-lg text-gray-700 leading-relaxed mb-6">
          World Direct Link, Corp. is a FinCEN-registered Money Services Business and a
          state-licensed money transmitter (NMLS ID 1119263). View our licenses by state
          and required consumer disclosures on our dedicated page.
        </p>
        <ButtonPrimary href="/licenses">View Licenses &amp; Regulatory Disclosures</ButtonPrimary>
      </Section>

      <CtaBand heading="Ready to send money home?">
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
