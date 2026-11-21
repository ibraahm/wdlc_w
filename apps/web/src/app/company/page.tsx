import { routes, pressReleasesPath } from '@/lib/routes';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  Section,
  SectionHeading,
  Card,
  FactTable,
  Callout,
  CtaBand,
  ButtonPrimary,
} from '@/components/ui';
import { company } from '@/lib/company';
import { seoMetadata } from '@/lib/page-metadata';
import { activeJurisdictionCount, homeStateLicense } from '@/lib/site';

// Corporate homepage: who we are, mission and vision, how we grow, how we
// govern, newsroom and contact. Every fact comes from the company's own
// published copy (About pages and site.ts). No growth figures are published,
// so none are shown.

export const metadata: Metadata = seoMetadata({
  path: routes.company.path,
  title: { absolute: `${company.legalName} | Corporate` },
  description:
    `${company.legalName} is a privately held, ${company.foundedState}-founded money transmitter serving diaspora families in the United States since ${company.foundedYear} through authorized agents. Mission, governance, compliance program, newsroom and partnerships.`,
});

export default function CompanyHomePage() {
  return (
    <>

      <section className="page-hero">
        <div className="shell home-hero-grid">
          <div>
            <div className="eyebrow"><span /><p>{company.legalName}</p></div>
            <h1>Connecting the world, <em>{`since ${company.foundedYear}.`}</em></h1>
            <p>
              {`A privately held, family-founded money transmitter, organized in ${company.foundedState} in ${company.foundedYear} to serve immigrant, refugee and diaspora families in the United States through authorized agents, under state licenses and federal registration.`}
            </p>
            <div className="button-row">
              <Link className="button" href="#partners">Partner with us</Link>
              <Link className="button button-secondary" href="#governance">Governance and compliance</Link>
            </div>
          </div>
          <div className="fact-grid" role="group" aria-label="Company at a glance">
            <div><b>{company.foundedYear}</b><span>Organized in Georgia, Nov 2</span></div>
            <div><b>{activeJurisdictionCount}</b><span>Licensed U.S. jurisdictions</span></div>
            <div><b>{company.nmls}</b><span>NMLS ID</span></div>
            <div><b>Private</b><span>No outside investment, ever</span></div>
          </div>
        </div>
      </section>

      <Section id="about">
        <SectionHeading eyebrow="About the company" title="Who we are" subtitle="A principal money transmitter and FinCEN-registered Money Services Business." />
        <div className="grid gap-12 lg:grid-cols-2 items-start">
          <div className="copy">
            <p>
              World Direct Link, Corp. is a privately held, for-profit corporation organized under the laws of the State
              of Georgia on {company.foundedDisplay}, to operate an international money transfer business. The company
              was previously named North American Money Transfer, Inc. and adopted its current name effective
              February 14, 2018.
            </p>
            <p>
              We are a principal money transmitter and a registered Money Services Business with the U.S. Department of
              the Treasury&rsquo;s Financial Crimes Enforcement Network. Our services are offered exclusively in U.S.
              dollars through our authorized delegate network, with payouts delivered through our foreign correspondent
              network.
            </p>
            <p>
              We have never taken outside investment. Every decision is made with the customer in mind, not a quarterly
              report. The same families have trusted us for more than twenty-five years, and our incentive is their
              loyalty.
            </p>
          </div>
          <FactTable
            rows={[
              { label: 'Legal name', value: company.legalName },
              { label: 'Former name', value: 'North American Money Transfer, Inc. (until Feb 14, 2018)' },
              { label: 'Organized', value: `${company.foundedDisplay} · State of ${company.foundedState}` },
              { label: 'Ownership', value: 'Privately held, family-founded · no public equity' },
              { label: 'Headquarters', value: `${company.address.line1}, ${company.address.city}, ${company.address.state} ${company.address.zip}` },
              { label: 'Regulatory status', value: `State-licensed money transmitter in ${activeJurisdictionCount} jurisdictions · FinCEN-registered MSB · NMLS ID ${company.nmls}` },
              { label: 'Primary service', value: 'International money remittance (USD) through authorized agents' },
              { label: 'Payout', value: 'Cash pickup, bank deposit and mobile wallet via correspondent partners' },
            ]}
          />
        </div>
      </Section>

      <Section muted id="mission">
        <SectionHeading eyebrow="Mission, vision and values" title="What we are here to do, and how" />
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            {/* Mission and vision are the company's published statements (About page). */}
            <div className="statement">
              To make supporting family abroad simple and dependable, one everyday transfer at a time.
            </div>
            <span className="kicker statement-label">Our mission</span>
          </div>
          <div>
            <div className="statement">
              To be the money transmitter families choose for the money that matters most at home, through a regulated
              network that our partners and regulators can rely on.
            </div>
            <span className="kicker statement-label">Our vision</span>
          </div>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Card title="Customer first">No outside investors. Our margins go back into better service, lower fees and compliance, not dividends or venture returns.</Card>
          <Card title="Direct accountability">When a customer or agent has a problem, they reach a real person with the authority to fix it.</Card>
          <Card title="Long-term thinking">We have served the same communities for more than twenty-five years. Our incentive is loyalty, not short-term growth.</Card>
          <Card title="Compliance as a standard">Every agent, correspondent and transaction is held to the same program, because the trust of regulators and families depends on it.</Card>
        </div>
      </Section>

      <Section>
        <SectionHeading eyebrow="Our story" title="Three chapters" subtitle="The dates are the company's own records; the chapters between them are the work of agents and families." />
        <div className="grid gap-5 lg:grid-cols-3">
          <Card title={`${company.foundedYear} · Organized in ${company.foundedState}`}>Incorporated on {company.foundedDisplay}, as North American Money Transfer, Inc., and licensed in Georgia as a money transmitter on {homeStateLicense.since}. Georgia remains our home state and regulator of record.</Card>
          <Card title="2018 · Became World Direct Link, Corp.">The company adopted its current name effective February 14, 2018, reflecting a network that reaches well beyond North America to Africa, the Middle East, the Caribbean and beyond.</Card>
          <Card title={`Today · ${activeJurisdictionCount} licensed jurisdictions`}>Active money transmitter licenses across the United States, a vetted correspondent network for payout, and an agent network supported by onboarding, training and a compliance program.</Card>
        </div>
      </Section>

      <Section muted id="growth">
        <SectionHeading eyebrow="Growth" title="How we grow, and how we don't" subtitle="Growth that outruns compliance is not growth we want. Each lever below is pulled only as the program behind it allows." />
        <div className="grid gap-10 lg:grid-cols-2">
          {[
            ['I', 'Licensing footprint', 'We enter a state when we are licensed there, and not before. Expansion follows the regulatory map: new jurisdictions are added through the NMLS licensing process, with each regulator’s requirements built into our program before the first agent opens.'],
            ['II', 'Agent network', 'Community businesses become authorized agents after due diligence, and stay authorized through risk-based re-review, training and certification, with a record of every location for us and for regulators.'],
            ['III', 'Corridors and correspondents', 'New destinations open when a payout partner passes our correspondent due diligence. Correspondents undergo annual review and ongoing risk-based monitoring, which is how we reach regions where traditional financial institutions do not operate.'],
            ['IV', 'Technology in service of agents', 'We build for the people who complete transfers: agent onboarding and due-diligence tracking, compliance training and certification, and a public locator that brings customers to the nearest authorized location.'],
            ['V', 'Independence', 'No outside capital means no pressure to grow faster than our controls. We reinvest in service, pricing and compliance, and we measure success by families choosing us for price, service and expertise.'],
          ].map(([num, title, body]) => (
            <div key={num} className="numbered">
              <span>{num}</span>
              <div>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="governance">
        <SectionHeading eyebrow="Governance and compliance" title="Built to the standard regulators expect" subtitle="The commitments behind every transaction, and the places to go when something needs attention." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Card title="BSA/AML program" href={routes.compliance.path}>Customer identification, transaction monitoring, suspicious-activity reporting, OFAC sanctions screening and independent review, applied across every agent and corridor.</Card>
          <Card title="Correspondent due diligence">Payout partners undergo annual due diligence and ongoing risk-based monitoring before and while they deliver funds for our customers.</Card>
          <Card title="Agent oversight" href={routes.agentResources.path}>A board-approved due-diligence checklist, risk-based re-review cadence, and required training with certification in BSA/AML, sanctions screening and fraud prevention.</Card>
          <Card title="Consumer protection" href={routes.licenses.path}>Written pre-payment disclosures, receipts, error-resolution rights and a published complaint process under federal remittance rules, with state regulator contacts listed for every license.</Card>
        </div>
      </Section>

      <Section muted id="partners">
        <SectionHeading eyebrow="Partners" title="Work with World Direct Link" subtitle="We grow through relationships: businesses that serve their communities as agents, and institutions that deliver funds in destination markets." />
        <div className="grid gap-5 lg:grid-cols-3">
          <Card title="Become an authorized agent">
            <p>For retailers and community businesses in a licensed jurisdiction. Compliance training, onboarding and settlement support are provided.</p>
            <div className="mt-5"><Link className="button" href={routes.becomeAgent.path}>Apply as an agent</Link></div>
          </Card>
          <Card title="Payout and correspondent partners">
            <p>Banks, mobile money operators and cash-payout networks in destination markets. Inquiries go to our operations team.</p>
            <div className="mt-5"><Link className="button button-secondary" href={routes.contact.path}>Partnership inquiries</Link></div>
          </Card>
          <Card title="Agent resources">
            <p>Regulatory notices, training material and support for authorized agents.</p>
            <div className="mt-5"><Link className="button button-secondary" href={routes.agentResources.path}>Agent resources</Link></div>
          </Card>
        </div>
      </Section>

      <Section id="newsroom">
        <div className="grid gap-12 lg:grid-cols-2 items-start">
          <div>
            <SectionHeading eyebrow="Newsroom" title="Company news and press" subtitle="Announcements, community initiatives, service updates and press releases from World Direct Link, Corp." />
            <div className="button-row mt-0">
              <Link className="button" href={routes.news.path}>Visit the newsroom</Link>
              <Link className="button button-secondary" href={pressReleasesPath}>Press releases</Link>
            </div>
          </div>
          <Card title="Media inquiries">
            <p>Journalists and researchers can reach the company by email. Please include your outlet and deadline.</p>
            <p className="sub-title">{company.email}<br />Toll-free {company.tollFree}</p>
          </Card>
        </div>
      </Section>

      <Section muted id="contact">
        <SectionHeading eyebrow="Contact" title="Reach the company" />
        <div className="grid gap-5 lg:grid-cols-3">
          <Card title="Headquarters">
            <p className="sub-title">{company.legalName}</p>
            <p>{company.address.line1}<br />{company.address.city}, {company.address.state} {company.address.zip}</p>
            <p>Toll-free {company.tollFree}<br />Office {company.phone}</p>
          </Card>
          <Card title="Customer support and complaints" href={routes.report.path}>
            <p className="sub-title">{company.emails.compliance}</p>
            <p>Questions about a transaction or a disclosure, and complaints. The process is published on the compliance pages.</p>
          </Card>
          <Card title="Agents, partners, general" href={routes.becomeAgent.path}>
            <p className="sub-title">{company.emails.general}</p>
            <p>Prospective agents, payout partners and general company inquiries.</p>
          </Card>
        </div>
        <div className="mt-6">
          <Callout variant="info">
            {company.legalName} is a licensed money transmitter and a FinCEN-registered Money Services Business (NMLS ID {company.nmls}).
            Money transmission is offered only through authorized agents in jurisdictions where the company holds an active license.
            Verify license status at nmlsconsumeraccess.org.
          </Callout>
        </div>
      </Section>

      <CtaBand heading="Looking to send money?" subtext="The customer site helps you find the nearest authorized agent and know what to bring.">
        <ButtonPrimary href={routes.home.path}>Go to the customer site</ButtonPrimary>
        <ButtonPrimary href={routes.findAgent.path}>Find an agent</ButtonPrimary>
      </CtaBand>
    </>
  );
}
