import { routes, corridorPath, absoluteUrl } from '@/lib/routes';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Section, SectionHeading, CtaBand, ButtonPrimary, ButtonSecondary, Breadcrumb, Card, Checklist } from '@/components/ui';
import ProofBar from '@/components/ProofBar';
import SendMoneyWidget from '@/components/SendMoneyWidget';
import { jsonLdScript } from '@/lib/locations-seo';
import {
  getCorridors,
  getCorridor,
  payoutMethods,
  payoutMethodsWithPartners,
  payoutPartner,
  relatedCorridors,
  PAYOUT_BLURB,
  RECIPIENT_NEEDS,
  corridorJsonLd,
  corridorFaqJsonLd,
  corridorFaqs,
  corridorOverview,
  countryFacts,
  toWidgetCountries,
} from '@/lib/corridors';
import { getSendMoneyConfig } from '@/lib/send-money-config';
import { getFeatures } from '@/lib/site-features';
import { breadcrumbJsonLd } from '@/lib/seo-schema';

// Statically generate a page for every network-map country at build time.
export async function generateStaticParams() {
  const corridors = await getCorridors();
  return corridors.map((c) => ({ country: c.slug }));
}

export async function generateMetadata({ params }: { params: { country: string } }): Promise<Metadata> {
  const c = await getCorridor(params.country);
  if (!c) return { title: 'Corridor not found | World Direct Link' };
  const methods = payoutMethodsWithPartners(c);
  const facts = countryFacts(c.name);
  const title = `Send Money to ${c.name} from the USA | World Direct Link`;
  const currencyBit = facts ? ` ${c.name}'s currency is the ${facts.currency} (${facts.code}).` : '';
  const description = `Send money from the United States to ${c.name} with World Direct Link, a licensed U.S. money transmitter (NMLS 1119263). Payout by ${methods.join(', ')}.${currencyBit} Find an agent near you.`;
  const url = absoluteUrl(corridorPath(c.slug));
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website' },
  };
}

export default async function CorridorPage({ params }: { params: { country: string } }) {
  const [c, all, cfg, features] = await Promise.all([
    getCorridor(params.country),
    getCorridors(),
    getSendMoneyConfig(),
    getFeatures(),
  ]);
  if (!cfg.enabled || !c) notFound();

  const methods = payoutMethods(c);
  const faqs = corridorFaqs(c, features['feature.requirementFaqs']);
  const facts = countryFacts(c.name);
  const overview = corridorOverview(c);
  const widgetCountries = toWidgetCountries(all);
  const others = relatedCorridors(c, all);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(corridorJsonLd(c)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(corridorFaqJsonLd(c, faqs)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbJsonLd([
        { name: 'Home', path: routes.home.path },
        { name: 'Send Money', path: routes.sendMoney.path },
        { name: c.name, path: corridorPath(c.slug) },
      ])) }} />

      <Section>
        <Breadcrumb items={[{ label: 'Home', href: routes.home.path }, { label: 'Send Money', href: routes.sendMoney.path }, { label: c.name }]} />
        <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_minmax(320px,420px)]">
          <div>
            <div className="eyebrow"><span /><p>USA → {c.name}</p></div>
            <h1 className="page-title">Send Money to {c.name} from the USA</h1>
            <p style={{ marginTop: '16px', color: 'var(--muted)', fontSize: '1.05rem', lineHeight: 1.8, maxWidth: '58ch' }}>
              Send money from the United States to {c.name}{facts ? `, in ${facts.region},` : ''} with World
              Direct Link - a licensed U.S. money transmitter serving families since 1999. Your
              recipient in {c.name} can receive funds by {methods.join(', ')}
              {facts ? `, and ${c.name}'s national currency is the ${facts.currency} (${facts.code})` : ''}.
            </p>
            <div style={{ marginTop: '28px', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              <ButtonPrimary href={`${routes.findAgent.path}?to=${encodeURIComponent(c.name)}`}>Find an agent to send</ButtonPrimary>
              <ButtonSecondary href={routes.becomeAgent.path}>Become an agent</ButtonSecondary>
            </div>
          </div>
          <div className="lg:justify-self-end">
            <SendMoneyWidget countries={widgetCountries} presetSlug={c.slug} transferTime={cfg.transferTime} feeNote={cfg.feeNote} />
          </div>
        </div>
      </Section>

      <ProofBar />
      <Section muted>
        <SectionHeading
          title={`How your recipient receives money in ${c.name}`}
          subtitle="World Direct Link works with correspondent partners to deliver funds by the methods available in each market."
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {methods.map((m) => {
            const partner = payoutPartner(c, m);
            return (
              <Card key={m} title={m}>
                {PAYOUT_BLURB[m] ?? `Funds are delivered to your recipient in ${c.name} by ${m.toLowerCase()}.`}
                {partner ? ` Payout partner in ${c.name}: ${partner}.` : null}
              </Card>
            );
          })}
        </div>
        {features['feature.recipientNeeds'] && methods.some((m) => RECIPIENT_NEEDS[m]) && (
          <div style={{ marginTop: '36px' }}>
            <h3 style={{ fontFamily: 'var(--display)', fontSize: '1.5rem', color: 'var(--navy)', marginBottom: '6px' }}>What your recipient needs</h3>
            <p style={{ color: 'var(--muted)', marginBottom: '18px', maxWidth: '62ch' }}>
              Share this with your recipient before you send. A name that matches their ID or account is the most common reason a payout goes smoothly.
            </p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {methods.filter((m) => RECIPIENT_NEEDS[m]).map((m) => (
                <div key={m} className="rounded-xl border border-[#e4e9ef] bg-white p-5">
                  <p style={{ fontWeight: 700, color: 'var(--navy)', marginBottom: '10px' }}>{m}</p>
                  <Checklist items={RECIPIENT_NEEDS[m]} />
                </div>
              ))}
            </div>
          </div>
        )}
      </Section>

      {/* Distinctive, verifiable per-country facts (currency + region) and any
          admin-authored overview - no fees, rates, or invented statistics. */}
      {(facts || overview) && (
        <Section>
          <SectionHeading title={`Good to know about ${c.name}`} />
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div>
              {overview ? (
                <p style={{ color: 'var(--muted)', fontSize: '1rem', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{overview}</p>
              ) : (
                <p style={{ color: 'var(--muted)', fontSize: '1rem', lineHeight: 1.8, maxWidth: '60ch' }}>
                  Families in {c.name} count on money from loved ones for everyday needs - food, rent, school
                  fees and healthcare. World Direct Link helps customers in the United States send that support
                  through authorized agent locations near them.
                </p>
              )}
            </div>
            {facts && (
              <aside className="rounded-2xl border border-[#e4e9ef] bg-white p-5">
                <p style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: '12px' }}>
                  {c.name} at a glance
                </p>
                <dl style={{ display: 'grid', gap: '10px', margin: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                    <dt style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Currency</dt>
                    <dd style={{ margin: 0, fontWeight: 600, textAlign: 'right', fontSize: '0.9rem' }}>{facts.currency} ({facts.code})</dd>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                    <dt style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Region</dt>
                    <dd style={{ margin: 0, fontWeight: 600, textAlign: 'right', fontSize: '0.9rem', textTransform: 'capitalize' }}>{facts.region}</dd>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                    <dt style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Payout options</dt>
                    <dd style={{ margin: 0, fontWeight: 600, textAlign: 'right', fontSize: '0.9rem' }}>{methods.join(', ')}</dd>
                  </div>
                </dl>
              </aside>
            )}
          </div>
        </Section>
      )}

      <Section>
        <SectionHeading title={`Sending money to ${c.name} - questions & answers`} />
        <div className="space-y-4" style={{ maxWidth: '760px' }}>
          {faqs.map((f) => (
            <div key={f.q} className="rounded-xl border border-[#e4e9ef] bg-white p-5">
              <p style={{ fontWeight: 700, color: 'var(--navy)' }}>{f.q}</p>
              <p style={{ marginTop: '8px', color: 'var(--muted)', lineHeight: 1.7 }}>{f.a}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section muted>
        <SectionHeading title="Other countries we serve" subtitle={`World Direct Link sends money from the USA to ${all.length} countries in our network.`} />
        <div className="flex flex-wrap gap-2">
          {others.map((o) => (
            <Link
              key={o.slug}
              href={corridorPath(o.slug)}
              className="rounded-full border border-[#e4e9ef] bg-white px-4 py-2 text-sm font-medium text-ink hover:border-primary"
            >
              Send to {o.name}
            </Link>
          ))}
          <Link href={routes.sendMoney.path} className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
            View all countries →
          </Link>
        </div>
      </Section>

      <CtaBand
        heading={`Send money to ${c.name} today`}
        subtext="Find your nearest authorized World Direct Link agent, or partner with us to serve your community."
      >
        <ButtonPrimary href={`${routes.findAgent.path}?to=${encodeURIComponent(c.name)}`}>Find an agent</ButtonPrimary>
        <ButtonPrimary href={routes.becomeAgent.path}>Become an agent</ButtonPrimary>
      </CtaBand>
    </>
  );
}
