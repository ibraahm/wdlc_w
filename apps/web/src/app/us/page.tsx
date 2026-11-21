import JsonLd from '@/components/JsonLd';
import { pageMetadata } from '@/lib/page-metadata';
import { routes, corridorPath } from '@/lib/routes';
import Link from 'next/link';
import {
  Section,
  SectionHeading,
  Card,
  Checklist,
  Accordion,
  Steps,
  StatStrip,
  Callout,
  CtaBand,
  ButtonPrimary,
} from '@/components/ui';
import { getCorridors } from '@/lib/corridors';
import { company } from '@/lib/company';
import { licenses, activeJurisdictionCount, homeStateLicense } from '@/lib/site';
import { websiteJsonLd } from '@/lib/seo-schema';

// Customer homepage. One job: guide a customer to an authorized agent (and a
// business to the agent application). Nothing here sells or quotes a transfer:
// World Direct Link does not take payments online, and fees and rates are
// disclosed by the agent in writing before payment.

export const metadata = pageMetadata(routes.home, {
    title: 'Find a Money Transfer Agent Near You',
    description:
      `Locate an authorized World Direct Link agent to send money to Somalia, Ethiopia, Africa and the Middle East. Licensed U.S. money transmitter (NMLS ${company.nmls}), serving customers since ${company.foundedYear}.`,
  });

const PAYOUT_OPTIONS = ['Cash pickup', 'Bank deposit', 'Mobile wallet'];

export default async function UsHomePage() {
  const corridors = getCorridors();
  const activeLicenses = licenses.filter((l) => (l.status ?? 'Active') === 'Active');

  return (
    <>
      <JsonLd data={websiteJsonLd()} />

      {/* Hero: the locator is the page's task card. Plain GET form, no client JS. */}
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

      <StatStrip
        stats={[
          { value: company.foundedYear, label: `Founded in ${company.foundedState}` },
          { value: String(activeJurisdictionCount), label: 'Licensed jurisdictions' },
          { value: company.nmls, label: 'NMLS ID' },
          { value: 'FinCEN', label: 'Registered MSB' },
        ]}
      />

      <Section>
        <SectionHeading eyebrow="How it works" title="What happens at the agent" subtitle="Three steps, one visit. The agent does the regulated work with you, face to face." />
        <Steps
          columns
          items={[
            { title: 'Bring your ID and your receiver’s details', body: 'A valid government photo ID, plus your receiver’s full name, country and how they want to collect. The agent verifies you under our anti-money-laundering program.' },
            { title: 'Review the written disclosure, then pay', body: 'You see the fee, exchange rate, any taxes and the exact amount delivered before any money changes hands. You can decline at no cost.' },
            { title: 'Share the reference number', body: 'Your receipt carries a reference number. Your receiver uses it, with their ID, to collect by cash pickup, bank deposit or mobile wallet.' },
          ]}
        />
      </Section>

      <Section muted>
        <SectionHeading eyebrow="Why an agent" title="Sent by a person you can see" subtitle="The protections of a licensed transfer, delivered in your neighborhood." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Card title="In your neighborhood">Shops you already know, run by people who speak your language and know your corridor.</Card>
          <Card title="Licensed and accountable">Every agent operates under World Direct Link&rsquo;s state licenses, federal registration and compliance program.</Card>
          <Card title="Nothing hidden">A written pre-payment disclosure with fee, rate and amount delivered. You decide before you pay.</Card>
          <Card title="Help from a person">Questions about a transfer go to the agent who sent it, backed by our team in Georgia.</Card>
        </div>
      </Section>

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

      <Section>
        <div className="split">
        <SectionHeading eyebrow="Questions" title="About visiting an agent" />
        <div>
          <Accordion
            items={[
              { q: 'Can I send money on this website or through an app?', a: 'No. World Direct Link transfers are completed in person at an authorized agent. The website helps you find the nearest agent, understand what to bring, and see where your family can collect.' },
              { q: 'How much will it cost?', a: 'Fees and exchange rates depend on the destination, amount and delivery method. Your agent shows them in a written pre-payment disclosure before you pay, and you can decline at no cost.' },
              { q: 'How do I know an agent is genuine?', a: `Every authorized location is listed in our locator and operates under World Direct Link, Corp.’s licenses (NMLS ID ${company.nmls}). If a location is not in the locator, call us before sending.` },
              { q: 'I already sent money. How do I check on it?', a: `Contact the agent who sent it, with the reference number on your receipt. Our support team can also help at ${company.tollFree}.` },
              { q: 'What if something goes wrong?', a: 'Federal remittance rules give you error-resolution rights. Contact us first; if your complaint is not resolved, your state regulator’s contact details are on our Licenses page.' },
            ]}
          />
        </div>
        </div>
      </Section>

      <CtaBand heading="Become a World Direct Link agent" subtext="Offer money transfers in your store with our compliance training, onboarding and settlement support.">
        <ButtonPrimary href={routes.becomeAgent.path}>Apply now</ButtonPrimary>
        <ButtonPrimary href={routes.agentResources.path}>Agent resources</ButtonPrimary>
      </CtaBand>
    </>
  );
}
