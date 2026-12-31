import Link from 'next/link';
import { Section, SectionHeading, Card, Checklist, Callout } from '@/components/ui';
import { company } from '@/lib/company';
import { getCorridors } from '@/lib/corridors';
import { routes, corridorPath } from '@/lib/routes';
import { licenses, activeJurisdictionCount, homeStateLicense } from '@/lib/site';
import type { ModuleComponents } from './shared';

// The parts of the customer home page that are code. Its one job is to guide
// a customer to an authorized agent (and a business to the agent
// application); nothing here sells or quotes a transfer: World Direct Link
// does not take payments online, and fees and rates are disclosed by the
// agent in writing before payment. The sections between these are blocks
// (packages/shared/src/pages/defaults/home.ts).

const PAYOUT_OPTIONS = ['Cash pickup', 'Bank deposit', 'Mobile wallet'];

/** The opening: the locator is the page's task card. A plain GET form, no client JS. */
export function HomeHero() {
  const corridors = getCorridors();
  return (
    <section className="page-hero" id="find">
      <div className="shell home-hero-grid">
        <div>
          <div className="eyebrow"><span /><p>{`Authorized agent network · since ${company.foundedYear}`}</p></div>
          <h1>Find your <em>nearest agent.</em></h1>
          <p>
            World Direct Link transfers are completed in person at authorized agents in your community.
            Tell us where you are and where your family is, and we will point you to the closest location.
          </p>
          <ul className="checks hero-points">
            <li>Agents across {activeJurisdictionCount} licensed U.S. jurisdictions</li>
            <li>Fee and exchange rate shown to you in writing before you pay</li>
            <li>Licensed money transmitter · NMLS ID {company.nmls}</li>
          </ul>
          <p className="hero-call">Prefer to call? Toll-free<b>{company.tollFree}</b></p>
        </div>

        <form className="locator card card-raised" action={routes.findAgent.path} method="get" aria-labelledby="locator-title">
          <h2 id="locator-title">Locate an agent</h2>
          <p>Search by where you are. Add a destination to see agents serving your corridor.</p>
          <label className="label" htmlFor="loc-q">Your city or ZIP code
            <input className="input" id="loc-q" name="q" type="text" maxLength={80} placeholder={`${company.address.city}, ${company.address.state} or ${company.address.zip}`} autoComplete="postal-code" />
          </label>
          <label className="label" htmlFor="loc-to">Sending to (optional)
            <select className="input" id="loc-to" name="to" defaultValue="">
              <option value="">Any destination</option>
              {corridors.map((c) => (
                <option key={c.slug} value={c.name}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="label" htmlFor="loc-payout">How they will receive (optional)
            <select className="input" id="loc-payout" name="payout" defaultValue="">
              <option value="">Any method</option>
              {PAYOUT_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
          <button className="button" type="submit">Show agents near me</button>
          <p>
            World Direct Link does not take payments online; every transfer is completed at an agent.
          </p>
          <p className="locator-alt"><Link className="textlink" href={routes.findAgent.path}>Browse all locations</Link></p>
        </form>
      </div>
    </section>
  );
}

/** Where the agents are (the licensed jurisdictions) and where they send (the destinations). */
export function HomeNetwork() {
  const corridors = getCorridors();
  const activeLicenses = licenses.filter((l) => (l.status ?? 'Active') === 'Active');
  return (
    <Section>
      <SectionHeading eyebrow="Our network" title="Where our agents are, and where they send" subtitle="Money transmission is offered only through authorized agents where the company holds an active license." />
      <div className="grid gap-12 lg:grid-cols-2">
        <div>
          <h3>Agents in {activeJurisdictionCount} U.S. jurisdictions</h3>
          <p className="copy mt-2">Georgia is our home state, licensed since {homeStateLicense.since}.</p>
          <ul className="hairline-list">
            {activeLicenses.map((l) => (
              <li key={l.state}>{l.state}{l.state === company.foundedState ? <span>Home state</span> : null}</li>
            ))}
          </ul>
          <p className="mt-5"><Link className="textlink" href={routes.licenses.path}>License numbers and regulators</Link></p>
        </div>
        <div>
          <h3>Destinations our agents serve</h3>
          <p className="copy mt-2">Each destination page explains how the receiver collects and which payout methods are available.</p>
          <div className="chips mt-5">
            {corridors.slice(0, 14).map((c) => (
              <Link prefetch={false} className="chip" key={c.slug} href={corridorPath(c.slug)}>{c.name}</Link>
            ))}
          </div>
          <p className="mt-5"><Link className="textlink" href={routes.sendMoney.path}>See every destination</Link></p>
        </div>
      </div>
    </Section>
  );
}

/** What to bring, for the sender and for the receiver. */
export function HomePrepare() {
  return (
    <Section muted id="prepare">
      <SectionHeading eyebrow="Before you visit" title="Arrive ready" subtitle="With these in hand, the visit takes minutes." />
      <div className="grid gap-5 md:grid-cols-2">
        <Card title="If you are sending">
          <Checklist items={[
            'Valid government-issued photo ID',
            'Receiver’s full legal name, as on their ID',
            'Receiver’s country and city',
            'How they will collect: cash pickup, bank account details, or mobile wallet number',
          ]} />
          <div className="mt-5"><Callout>For larger amounts the agent may ask for additional information under our anti-money-laundering program.</Callout></div>
        </Card>
        <Card title="If you are collecting">
          <Checklist items={[
            'Valid photo ID matching the name the sender gave',
            'The reference number from the sender’s receipt',
            'The expected amount and the sender’s name',
          ]} />
          <div className="mt-5"><Callout>Cash pickup is at a payout partner in your country. Bank and mobile wallet deliveries arrive in the account the sender named.</Callout></div>
        </Card>
      </div>
    </Section>
  );
}

/** The two closing invitations: call us, and become an agent. */
export function HomeHelp() {
  return (
    <Section>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="card">
          <div className="eyebrow"><span /><p>No agent near you?</p></div>
          <h3 className="text-[1.625rem]">Call us and we will find the closest one.</h3>
          <p className="copy my-4">Our team in {company.address.city}, Georgia can locate an agent, confirm a destination or help with an existing transfer. Toll-free {company.tollFree}.</p>
          <Link className="button" href={routes.contact.path}>Contact us</Link>
        </div>
        <div className="card">
          <div className="eyebrow"><span /><p>For businesses</p></div>
          <h3 className="text-[1.625rem]">Become the agent your community sends from.</h3>
          <p className="copy my-4">Grocery stores, phone shops and community businesses in a licensed jurisdiction can apply. We provide compliance training, onboarding and settlement support.</p>
          <Link className="button button-secondary" href={routes.becomeAgent.path}>Apply to become an agent</Link>
        </div>
      </div>
    </Section>
  );
}

export const HOME_MODULES: ModuleComponents = {
  'home.hero': HomeHero,
  'home.network': HomeNetwork,
  'home.prepare': HomePrepare,
  'home.help': HomeHelp,
};
