import { routes } from '@/lib/routes';
import Link from 'next/link';
import { PageHero, Section, SectionHeading, FactTable, ButtonPrimary, CtaBand } from '@/components/ui';
import ProofBar from '@/components/ProofBar';
import { activeJurisdictionCount, company } from '@/lib/site';
import { getCmsPage, cmsMetadata } from '@/lib/cms';
import BlockRenderer from '@/components/BlockRenderer';

export async function generateMetadata() {
  const page = await getCmsPage('about');
  return cmsMetadata(page, {
    title: 'About Us | World Direct Link',
    description: 'World Direct Link, Corp. is a state-licensed money transmitter and FinCEN-registered Money Services Business (NMLS 1119263) headquartered in Stone Mountain, Georgia, operating since 1999.',
  });
}

export default async function AboutPage() {
  const cmsPage = await getCmsPage('about');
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
        subtitle="A licensed U.S. money transmitter since 1999."
      />
      <ProofBar />

      {/* Who we are - factual, verifiable statements only */}
      <Section>
        <div className="max-w-3xl space-y-6 text-lg text-gray-700 leading-relaxed">
          <p>
            World Direct Link, Corp. is a state-licensed money transmitter and FinCEN-registered Money
            Services Business headquartered in Stone Mountain, Georgia. Since 1999, we have provided
            in-person money transfer services through authorized agent locations in the United States and
            established payout partners abroad.
          </p>
          <p>
            Nearly all of the transfers we handle are family support - money our customers send home for
            everyday needs - and most are $500 or less.
          </p>
          <p>
            Our business is built on long-term relationships with our agents, our banking and payout
            partners, and the regulators who supervise our licenses.
          </p>
        </div>
      </Section>

      {/* Mission and vision - company statements, not notice boxes */}
      <Section muted>
        <div className="grid max-w-5xl gap-10 md:grid-cols-2">
          {[
            {
              label: 'Our mission',
              text: 'To make supporting family abroad simple and dependable, one everyday transfer at a time.',
            },
            {
              label: 'Our vision',
              text: 'To be the money transmitter families choose for the money that matters most at home, through a regulated network that our partners and regulators can rely on.',
            },
          ].map((s) => (
            <figure key={s.label}>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">{s.label}</p>
              <blockquote
                className="mt-4 border-l-2 border-gold pl-6 text-2xl leading-snug text-navy"
                style={{ fontFamily: 'var(--display)' }}
              >
                {s.text}
              </blockquote>
            </figure>
          ))}
        </div>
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
                  <Link href={routes.licenses.path} className="font-medium text-primary hover:underline">View licenses →</Link>
                </>
              ),
            },
            { label: 'Headquarters', value: `${company.address.line1}, ${company.address.city}, ${company.address.state} ${company.address.zip}` },
            { label: 'Toll-free', value: company.tollFree },
            { label: 'General email', value: company.emails.general },
          ]}
        />
      </Section>

      {/* How we operate */}
      <Section muted>
        <SectionHeading title="How we operate" />
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              title: 'Licensed and registered',
              body: `State-licensed in ${activeJurisdictionCount} U.S. jurisdictions and registered with FinCEN as a Money Services Business.`,
              link: { href: routes.licenses.path, label: 'Licenses & disclosures' },
            },
            {
              title: 'Authorized agents',
              body: 'Transfers are sent in person, in U.S. dollars, at authorized World Direct Link agent locations in the United States.',
              link: { href: routes.findAgent.path, label: 'Find an agent' },
            },
            {
              title: 'Established payout partners',
              body: 'Funds are paid out through partners in each destination country, by cash pickup, bank deposit or mobile wallet where available.',
              link: { href: routes.sendMoney.path, label: 'Countries we serve' },
            },
          ].map((item) => (
            <div key={item.title} className="rounded-xl border border-gray-200 bg-white p-6">
              <h3 className="text-base font-semibold text-gray-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-700">{item.body}</p>
              <Link href={item.link.href} className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">
                {item.link.label} →
              </Link>
            </div>
          ))}
        </div>
      </Section>

      {/* Institutional contacts */}
      <Section>
        <SectionHeading title="For partners and regulators" />
        <dl className="grid gap-6 text-sm md:grid-cols-2">
          <div>
            <dt className="font-semibold text-gray-900">Banking, payout and agent partnerships</dt>
            <dd className="mt-1 text-gray-700">
              <a href={`mailto:${company.emails.general}`} className="text-primary hover:underline">{company.emails.general}</a>
              {' · '}
              <a href={`tel:${company.tollFree}`} className="hover:text-primary">{company.tollFree}</a>
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-gray-900">Regulatory and law enforcement requests</dt>
            <dd className="mt-1 text-gray-700">
              See <Link href={routes.lawEnforcement.path} className="text-primary hover:underline">Law Enforcement Requests</Link>{' '}
              for how to submit a request.
            </dd>
          </div>
        </dl>
      </Section>

      <CtaBand heading="Ready to send money?">
        <ButtonPrimary href={routes.findAgent.path}>Find an Agent</ButtonPrimary>
        <Link
          href={routes.sendMoney.path}
          className="inline-flex items-center justify-center px-6 py-3 rounded-md border border-white/50 text-white font-semibold hover:bg-white/10 transition-colors"
        >
          Send Money
        </Link>
      </CtaBand>
    </>
  );
}
