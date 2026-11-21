import { pageMetadata } from '@/lib/page-metadata';
import { routes } from '@/lib/routes';
import Link from 'next/link';
import { PageHero, Section, SectionHeading, FactTable, ButtonPrimary, CtaBand } from '@/components/ui';
import ProofBar from '@/components/ProofBar';
import { company } from '@/lib/company';
import { activeJurisdictionCount } from '@/lib/site';

export const metadata = pageMetadata(routes.about, {
    title: 'About Us',
    description: `World Direct Link, Corp. is a state-licensed money transmitter and FinCEN-registered Money Services Business (NMLS ${company.nmls}) headquartered in Stone Mountain, Georgia, operating since ${company.foundedYear}.`,
  });

export default async function AboutPage() {

  return (
    <>
      <PageHero
        eyebrow="About Us"
        title="About World Direct Link"
        subtitle={`Serving customers since ${company.foundedYear}.`}
      />
      <ProofBar />

      {/* Factual, verifiable statements only. */}
      <Section>
        <div className="copy text-lg">
          <p>
            {`World Direct Link, Corp. is a state-licensed money transmitter and FinCEN-registered Money Services Business headquartered in Stone Mountain, Georgia. Since ${company.foundedYear}, we have provided in-person money transfer services through authorized agent locations in the United States and established payout partners abroad.`}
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

      {/* Company statements, so not styled as notice boxes. */}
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
              <p className="kicker">{s.label}</p>
              <blockquote className="statement">
                {s.text}
              </blockquote>
            </figure>
          ))}
        </div>
      </Section>

      {/* The one place on the site that lists the company facts together. */}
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
                  <Link href={routes.licenses.path}>View licenses →</Link>
                </>
              ),
            },
            { label: 'Headquarters', value: `${company.address.line1}, ${company.address.city}, ${company.address.state} ${company.address.zip}` },
            { label: 'Toll-free', value: company.tollFree },
            { label: 'General email', value: company.emails.general },
          ]}
        />
      </Section>

      <Section muted>
        <SectionHeading title="How we operate" />
        <div className="grid gap-5 md:grid-cols-3">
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
            <div key={item.title} className="card">
              <h3>{item.title}</h3>
              <p className="card-body">{item.body}</p>
              <Link href={item.link.href} className="link mt-4 inline-block text-[0.9375rem]">
                {item.link.label} →
              </Link>
            </div>
          ))}
        </div>
      </Section>

      <Section>
        <SectionHeading title="For partners and regulators" />
        <dl className="grid gap-6 md:grid-cols-2">
          <div>
            <dt className="sub-title">Banking, payout and agent partnerships</dt>
            <dd className="copy mt-1">
              <a href={`mailto:${company.emails.general}`}>{company.emails.general}</a>
              {' · '}
              <a href={`tel:${company.tollFree}`}>{company.tollFree}</a>
            </dd>
          </div>
          <div>
            <dt className="sub-title">Regulatory and law enforcement requests</dt>
            <dd className="copy mt-1">
              See <Link href={routes.lawEnforcement.path}>Law Enforcement Requests</Link>{' '}
              for how to submit a request.
            </dd>
          </div>
        </dl>
      </Section>

      <CtaBand heading="Ready to send money?">
        <ButtonPrimary href={routes.findAgent.path}>Find an Agent</ButtonPrimary>
        <Link
          href={routes.sendMoney.path}
          className="button"
        >
          Send Money
        </Link>
      </CtaBand>
    </>
  );
}
