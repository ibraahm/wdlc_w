import Link from 'next/link';
import type { Metadata } from 'next';
import {
  Section,
  SectionHeading,
  Card,
  FactTable,
  Callout,
  CtaBand,
  ButtonOnDark,
} from '@/components/ui';
import { company, activeJurisdictionCount, PORTAL_URL } from '@/lib/site';
import { SITE_URL, pageTitle } from '@/lib/cms';
import { organizationJsonLd } from '@/lib/seo-schema';
import { jsonLdScript } from '@/lib/locations-seo';

// Corporate homepage: who we are, mission and vision, how we grow, how we
// govern, newsroom and contact. Every fact comes from the company's own
// published copy (About pages and site.ts). No growth figures are published,
// so none are shown.

export const metadata: Metadata = {
  title: pageTitle('World Direct Link, Corp. | Corporate'),
  description:
    'World Direct Link, Corp. is a privately held, Georgia-founded money transmitter serving diaspora families in the United States since 1999 through authorized agents. Mission, governance, compliance program, newsroom and partnerships.',
  alternates: { canonical: `${SITE_URL}/company` },
};

export default function CompanyHomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(organizationJsonLd()) }} />

      <section className="page-hero page-hero-light">
        <div className="shell home-hero-grid" style={{ alignItems: 'end' }}>
          <div>
            <div className="eyebrow"><span /><p style={{ color: 'var(--gold)', margin: 0, maxWidth: 'none' }}>{company.legalName}</p></div>
            <h1>Connecting the world, <em>since 1999.</em></h1>
            <p>
              A privately held, family-founded money transmitter, organized in Georgia in 1999 to serve immigrant,
              refugee and diaspora families in the United States through authorized agents, under state licenses and
              federal registration.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '18px', marginTop: '40px' }}>
              <Link className="button button-navy" href="#partners">Partner with us</Link>
              <Link className="button button-outline" href="#governance">Governance and compliance</Link>
            </div>
          </div>
          <div className="hero-facts" aria-label="Company at a glance">
            <div><b>1999</b><span>Organized in Georgia, Nov 2</span></div>
            <div><b>{activeJurisdictionCount}</b><span>Licensed U.S. jurisdictions</span></div>
            <div><b>{company.nmls}</b><span>NMLS ID</span></div>
            <div><b>Private</b><span>No outside investment, ever</span></div>
          </div>
        </div>
      </section>

      <Section id="about">
        <SectionHeading eyebrow="About the company" title="Who we are" subtitle="A principal money transmitter and FinCEN-registered Money Services Business." />
        <div className="grid gap-12 lg:grid-cols-2 items-start">
          <div className="prose-content" style={{ fontSize: '1.02rem' }}>
            <p>
              World Direct Link, Corp. is a privately held, for-profit corporation organized under the laws of the State
              of Georgia on {company.foundedDisplay}, to operate an international money transfer business. The company
              was previously named North American Money Transfer, Inc. and adopted its current name effective
              February 14, 2018.
            </p>
            <p style={{ marginTop: '18px' }}>
              We are a principal money transmitter and a registered Money Services Business with the U.S. Department of
              the Treasury&rsquo;s Financial Crimes Enforcement Network. Our services are offered exclusively in U.S.
              dollars through our authorized delegate network, with payouts delivered through our foreign correspondent
              network.
            </p>
            <p style={{ marginTop: '18px' }}>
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
            <div className="callout-gold statement">
              We are dedicated to providing fast, affordable, and reliable money transfer services to immigrants,
              refugees, and diaspora communities who support their families and loved ones. Through our correspondent
              network, we reach regions where traditional financial institutions do not operate. Our success is
              measured by clients choosing us for our price, service, and expertise.
            </div>
            <span className="statement-label">Our mission</span>
          </div>
          <div>
            {/* Vision wording drafted from the mission and the company's published
                "privately held" copy; pending leadership approval. */}
            <div className="callout-info statement">
              To be the most trusted way for diaspora families in the United States to support loved ones at home: a
              licensed company whose agents are part of the communities they serve, and whose standards of compliance
              and care are chosen freely by customers who could go anywhere else.
            </div>
            <span className="statement-label">Our vision</span>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" style={{ marginTop: '20px' }}>
          <Card title="Customer first">No outside investors. Our margins go back into better service, lower fees and compliance, not dividends or venture returns.</Card>
          <Card title="Direct accountability">When a customer or agent has a problem, they reach a real person with the authority to fix it.</Card>
          <Card title="Long-term thinking">We have served the same communities for more than twenty-five years. Our incentive is loyalty, not short-term growth.</Card>
          <Card title="Compliance as a standard">Every agent, correspondent and transaction is held to the same program, because the trust of regulators and families depends on it.</Card>
        </div>
      </Section>

      <Section>
        <SectionHeading eyebrow="Our story" title="Three chapters" subtitle="The dates are the company's own records; the chapters between them are the work of agents and families." />
        <div className="grid gap-5 lg:grid-cols-3">
          <Card title="1999 · Organized in Georgia">Incorporated on {company.foundedDisplay}, as North American Money Transfer, Inc., and licensed in Georgia as a seller of payment instruments and money transmitter in the same year. Georgia remains our home state and regulator of record.</Card>
          <Card title="2018 · Became World Direct Link, Corp.">The company adopted its current name effective February 14, 2018, reflecting a network that reaches well beyond North America to Africa, the Middle East, the Caribbean and beyond.</Card>
          <Card title={`Today · ${activeJurisdictionCount} licensed jurisdictions`}>Active money transmitter licenses across the United States, a vetted correspondent network for payout, and an agent network supported by a secure portal and a compliance training program.</Card>
        </div>
      </Section>

      <Section muted id="growth">
        <SectionHeading eyebrow="Growth" title="How we grow, and how we don't" subtitle="Growth that outruns compliance is not growth we want. Each lever below is pulled only as the program behind it allows." />
        <div className="grid gap-10 lg:grid-cols-2">
          {[
            ['I', 'Licensing footprint', 'We enter a state when we are licensed there, and not before. Expansion follows the regulatory map: new jurisdictions are added through the NMLS licensing process, with each regulator’s requirements built into our program before the first agent opens.'],
            ['II', 'Agent network', 'Community businesses become authorized agents after due diligence, and stay authorized through risk-based re-review, training and certification. The agent portal gives every location a secure transaction system and a record for us and for regulators.'],
            ['III', 'Corridors and correspondents', 'New destinations open when a payout partner passes our correspondent due diligence. Correspondents undergo annual review and ongoing risk-based monitoring, which is how we reach regions where traditional financial institutions do not operate.'],
            ['IV', 'Technology in service of agents', 'We build for the people who complete transfers: a transaction portal, a training and certification platform with versioned courses, document and due-diligence tracking, and a public locator that brings customers to the nearest authorized location.'],
            ['V', 'Independence', 'No outside capital means no pressure to grow faster than our controls. We reinvest in service, pricing and compliance, and we measure success by families choosing us for price, service and expertise.'],
          ].map(([num, title, body]) => (
            <div key={num} style={{ display: 'grid', gridTemplateColumns: '48px 1fr', gap: '20px', paddingBottom: '28px', borderBottom: '1px solid var(--smoke)' }}>
              <span style={{ fontFamily: 'var(--display)', fontSize: '1.6rem', fontWeight: 300, color: 'var(--gold)', lineHeight: 1.2 }}>{num}</span>
              <div>
                <h3 style={{ color: 'var(--navy)', fontFamily: 'var(--display)', fontWeight: 400, fontSize: '1.5rem' }}>{title}</h3>
                <p style={{ color: 'var(--muted)', marginTop: '10px', lineHeight: 1.85, fontSize: '0.95rem' }}>{body}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="governance">
        <SectionHeading eyebrow="Governance and compliance" title="Built to the standard regulators expect" subtitle="The commitments behind every transaction, and the places to go when something needs attention." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Card title="BSA/AML program" href="/company/compliance">Customer identification, transaction monitoring, suspicious-activity reporting, OFAC sanctions screening and independent review, applied across every agent and corridor.</Card>
          <Card title="Correspondent due diligence" href="/us/agents/partners">Payout partners undergo annual due diligence and ongoing risk-based monitoring before and while they deliver funds for our customers.</Card>
          <Card title="Agent oversight" href="/us/agents/resources">A board-approved due-diligence checklist, risk-based re-review cadence, and required training with certification in BSA/AML, sanctions screening and fraud prevention.</Card>
          <Card title="Consumer protection" href="/company/licenses">Written pre-payment disclosures, receipts, error-resolution rights and a published complaint process under federal remittance rules, with state regulator contacts listed for every license.</Card>
        </div>
      </Section>

      <Section muted id="partners">
        <SectionHeading eyebrow="Partners" title="Work with World Direct Link" subtitle="We grow through relationships: businesses that serve their communities as agents, and institutions that deliver funds in destination markets." />
        <div className="grid gap-5 lg:grid-cols-3">
          <Card title="Become an authorized agent">
            <p>For retailers and community businesses in a licensed jurisdiction. Compliance training, a secure portal and settlement support are provided.</p>
            <div style={{ marginTop: '20px' }}><Link className="button button-navy" href="/us/agents/become-an-agent">Apply as an agent</Link></div>
          </Card>
          <Card title="Payout and correspondent partners">
            <p>Banks, mobile money operators and cash-payout networks in destination markets. Inquiries go to our operations team.</p>
            <div style={{ marginTop: '20px' }}><Link className="button button-outline" href="/us/agents/partners">Partnership inquiries</Link></div>
          </Card>
          <Card title="Agent portal">
            <p>Existing agents sign in for transactions, training courses, certificates, regulatory notices and support.</p>
            <div style={{ marginTop: '20px' }}><a className="button button-outline" href={PORTAL_URL} target="_blank" rel="noopener noreferrer">Agent login</a></div>
          </Card>
        </div>
      </Section>

      <Section id="newsroom">
        <div className="grid gap-12 lg:grid-cols-2 items-start">
          <div>
            <SectionHeading eyebrow="Newsroom" title="Company news and press" subtitle="Announcements, community initiatives, service updates and press releases from World Direct Link, Corp." />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '18px' }}>
              <Link className="button button-navy" href="/company/news">Visit the newsroom</Link>
              <Link className="button button-outline" href="/company/news/press">Press releases</Link>
            </div>
          </div>
          <Card title="Media inquiries">
            <p>Journalists and researchers can reach the company by email. Please include your outlet and deadline.</p>
            <p style={{ marginTop: '16px', color: 'var(--navy)', fontWeight: 400 }}>{company.email}<br />Toll-free {company.tollFree}</p>
          </Card>
        </div>
      </Section>

      <Section muted id="contact">
        <SectionHeading eyebrow="Contact" title="Reach the company" />
        <div className="grid gap-5 lg:grid-cols-3">
          <Card title="Headquarters">
            <p style={{ color: 'var(--navy)', fontWeight: 400 }}>{company.legalName}</p>
            <p>{company.address.line1}<br />{company.address.city}, {company.address.state} {company.address.zip}</p>
            <p style={{ marginTop: '10px' }}>Toll-free {company.tollFree}<br />Office {company.phone}</p>
          </Card>
          <Card title="Customer support and complaints" href="/us/compliance/report">
            <p style={{ color: 'var(--navy)', fontWeight: 400 }}>{company.emails.compliance}</p>
            <p>Questions about a transaction or a disclosure, and complaints. The process is published on the compliance pages.</p>
          </Card>
          <Card title="Agents, partners, general" href="/us/agents/become-an-agent">
            <p style={{ color: 'var(--navy)', fontWeight: 400 }}>{company.emails.general}</p>
            <p>Prospective agents, payout partners and general company inquiries.</p>
          </Card>
        </div>
        <div style={{ marginTop: '24px' }}>
          <Callout variant="info">
            {company.legalName} is a licensed money transmitter and a FinCEN-registered Money Services Business (NMLS ID {company.nmls}).
            Money transmission is offered only through authorized agents in jurisdictions where the company holds an active license.
            Verify license status at nmlsconsumeraccess.org.
          </Callout>
        </div>
      </Section>

      <CtaBand heading="Looking to send money?" subtext="The customer site helps you find the nearest authorized agent and know what to bring.">
        <ButtonOnDark href="/us">Go to the customer site</ButtonOnDark>
        <ButtonOnDark href="/us/find-an-agent">Find an agent</ButtonOnDark>
      </CtaBand>
    </>
  );
}
