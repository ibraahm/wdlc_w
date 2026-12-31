import Link from 'next/link';
import { Section, SectionHeading, Card, Callout } from '@/components/ui';
import { company } from '@/lib/company';
import { routes, pressReleasesPath } from '@/lib/routes';
import { activeJurisdictionCount } from '@/lib/site';
import type { ModuleComponents } from './shared';

// The parts of the corporate home page that are code. Every fact comes from
// the company's own published copy (the About page and lib/site.ts); no growth
// figures are published, so none are shown. The sections between these are
// blocks (packages/shared/src/pages/defaults/company.ts).

/** The opening, with the company's key figures beside it. */
export function CompanyHero() {
  return (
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
  );
}

/** Mission and vision: the company's published statements (also on the About page). */
export function CompanyStatements() {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div>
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
  );
}

/** How the company grows, as five numbered commitments. */
export function CompanyGrowth() {
  return (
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
  );
}

export function CompanyNewsroom() {
  return (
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
  );
}

export function CompanyContact() {
  return (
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
  );
}

export const COMPANY_MODULES: ModuleComponents = {
  'company.hero': CompanyHero,
  'company.statements': CompanyStatements,
  'company.growth': CompanyGrowth,
  'company.newsroom': CompanyNewsroom,
  'company.contact': CompanyContact,
};
