import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Section, SectionHeading, CtaBand, ButtonOnDark, ButtonPrimary, ButtonSecondary, Breadcrumb, Card } from '@/components/ui';
import SendMoneyWidget from '@/components/SendMoneyWidget';
import { PORTAL_URL } from '@/lib/site';
import { SITE_URL, jsonLdScript } from '@/lib/locations-seo';
import {
  getCorridors,
  getCorridor,
  payoutMethods,
  PAYOUT_BLURB,
  corridorJsonLd,
  corridorFaqJsonLd,
  corridorFaqs,
  corridorOverview,
  countryFacts,
  toWidgetCountries,
} from '@/lib/corridors';
import { getSendMoneyConfig } from '@/lib/send-money-config';
import { breadcrumbJsonLd } from '@/lib/seo-schema';
import { pageTitle } from '@/lib/cms';

// Statically generate a page for every network-map country at build time.
export async function generateStaticParams() {
  const corridors = await getCorridors();
  return corridors.map((c) => ({ country: c.slug }));
}

export async function generateMetadata({ params }: { params: { country: string } }): Promise<Metadata> {
  const c = await getCorridor(params.country);
  if (!c) return { title: pageTitle('Corridor not found | World Direct Link') };
  const methods = payoutMethods(c);
  const title = `Send Money to ${c.name} from the USA | World Direct Link`;
  // Kept within ~160 characters so it is not truncated in search results. The
  // currency and region facts live in the page body and FAQ, not the snippet.
  const description = `Send money from the United States to ${c.name} with World Direct Link, a licensed U.S. money transmitter. Payout by ${methods.join(', ')}. Find an agent near you.`;
  const url = `${SITE_URL}/us/send-money/${c.slug}`;
  return {
    title: pageTitle(title),
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website' },
  };
}

export default async function CorridorPage({ params }: { params: { country: string } }) {
  const [c, all, cfg] = await Promise.all([
    getCorridor(params.country),
    getCorridors(),
    getSendMoneyConfig(),
  ]);
  if (!cfg.enabled || !c) notFound();

  const methods = payoutMethods(c);
  const faqs = corridorFaqs(c);
  const facts = countryFacts(c.name);
  const overview = corridorOverview(c);
  const mobilePartners = c.payoutDetails?.mobileMoney ?? [];
  const widgetCountries = toWidgetCountries(all);
  // A small set of sibling corridors for internal linking (SEO + navigation).
  const others = all.filter((x) => x.slug !== c.slug).slice(0, 12);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(corridorJsonLd(c)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(corridorFaqJsonLd(c, faqs)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbJsonLd([
        { name: 'Home', path: '/us' },
        { name: 'Send Money', path: '/us/send-money' },
        { name: c.name, path: `/us/send-money/${c.slug}` },
      ])) }} />

      <Section>
        <Breadcrumb items={[{ label: 'Home', href: '/us' }, { label: 'Send Money', href: '/us/send-money' }, { label: c.name }]} />
        <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_minmax(320px,420px)]">
          <div>
            <div className="eyebrow"><span /><p>USA → {c.name}</p></div>
            <h1 style={{ marginTop: '12px' }}>Send Money to {c.name} from the USA</h1>
            <p style={{ marginTop: '16px', color: 'var(--muted)', fontSize: '1.05rem', lineHeight: 1.8, maxWidth: '58ch' }}>
              Send money from the United States to {c.name}{facts ? `, in ${facts.region},` : ''} with World
              Direct Link - a licensed U.S. money transmitter serving diaspora families since 1999. Your
              recipient in {c.name} can receive funds by {methods.join(', ')}
              {facts ? `, and ${c.name}'s national currency is the ${facts.currency} (${facts.code})` : ''}.
            </p>
            <div style={{ marginTop: '28px', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              <ButtonPrimary href={`/us/find-an-agent?to=${encodeURIComponent(c.name)}`}>Find an agent to send</ButtonPrimary>
              <ButtonSecondary href="/us/agents/become-an-agent">Become an agent</ButtonSecondary>
            </div>
          </div>
          <div className="lg:justify-self-end">
            <SendMoneyWidget countries={widgetCountries} presetSlug={c.slug} transferTime={cfg.transferTime} feeNote={cfg.feeNote} appComingSoon={cfg.appComingSoon} />
          </div>
        </div>
      </Section>

      <Section muted>
        <SectionHeading
          title={`How your recipient receives money in ${c.name}`}
          subtitle="World Direct Link works with correspondent partners to deliver funds by the methods available in each market."
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {methods.map((m) => (
            <Card key={m} title={m}>
              {PAYOUT_BLURB[m] ?? `Funds are delivered to your recipient in ${c.name} by ${m.toLowerCase()}.`}
            </Card>
          ))}
        </div>
        {mobilePartners.length > 0 ? (
          <p style={{ marginTop: '20px', color: 'var(--muted)', fontSize: '0.9rem' }}>
            Mobile wallet partners in {c.name}: {mobilePartners.join(', ')}.
          </p>
        ) : null}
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
                  For families across {facts?.region ?? c.name}, money sent by relatives working abroad is an
                  important way to stay connected and support loved ones back home. World Direct Link helps the{' '}
                  {c.name} community in the United States send money to family and friends through a network of
                  authorized agents.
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
              href={`/us/send-money/${o.slug}`}
              className="rounded-full border border-[#e4e9ef] bg-white px-4 py-2 text-sm font-medium text-ink hover:border-primary"
            >
              Send to {o.name}
            </Link>
          ))}
          <Link href="/us/send-money" className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
            View all countries →
          </Link>
        </div>
      </Section>

      <CtaBand
        heading={`Send money to ${c.name} today`}
        subtext="Find your nearest authorized World Direct Link agent, or partner with us to serve your community."
      >
        <ButtonOnDark href={`/us/find-an-agent?to=${encodeURIComponent(c.name)}`}>Find an agent</ButtonOnDark>
        <ButtonOnDark href={PORTAL_URL} external>Agent login</ButtonOnDark>
      </CtaBand>
    </>
  );
}
