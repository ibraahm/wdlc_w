import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Section, SectionHeading, CtaBand, ButtonOnDark, ButtonPrimary, ButtonSecondary, Breadcrumb, Card } from '@/components/ui';
import SendMoneyWidget from '@/components/SendMoneyWidget';
import { PORTAL_URL } from '@/lib/site';
import { getCmsSetting } from '@/lib/cms';
import { SITE_URL, jsonLdScript } from '@/lib/locations-seo';
import {
  getCorridors,
  getCorridor,
  payoutMethods,
  PAYOUT_BLURB,
  corridorJsonLd,
  corridorFaqJsonLd,
  corridorFaqs,
} from '@/lib/corridors';

// Statically generate a page for every network-map country at build time.
export async function generateStaticParams() {
  const corridors = await getCorridors();
  return corridors.map((c) => ({ country: c.slug }));
}

export async function generateMetadata({ params }: { params: { country: string } }): Promise<Metadata> {
  const c = await getCorridor(params.country);
  if (!c) return { title: 'Corridor not found | World Direct Link' };
  const methods = payoutMethods(c);
  const title = `Send Money to ${c.name} from the USA | World Direct Link`;
  const description = `Send money from the United States to ${c.name} with World Direct Link, a licensed U.S. money transmitter (NMLS 1119263). Payout by ${methods.join(', ')}. Find an agent near you.`;
  const url = `${SITE_URL}/send-money/${c.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website' },
  };
}

export default async function CorridorPage({ params }: { params: { country: string } }) {
  const [c, all, enabled] = await Promise.all([
    getCorridor(params.country),
    getCorridors(),
    getCmsSetting<boolean>('sendMoney.enabled', true),
  ]);
  if (!enabled || !c) notFound();

  const methods = payoutMethods(c);
  const faqs = corridorFaqs(c);
  const widgetCountries = all.map((x) => ({ name: x.name, slug: x.slug, payoutTypes: x.payoutTypes }));
  // A small set of sibling corridors for internal linking (SEO + navigation).
  const others = all.filter((x) => x.slug !== c.slug).slice(0, 12);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(corridorJsonLd(c)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(corridorFaqJsonLd(c, faqs)) }} />

      <Section>
        <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Send Money', href: '/send-money' }, { label: c.name }]} />
        <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_minmax(320px,420px)]">
          <div>
            <div className="eyebrow"><span /><p>USA → {c.name}</p></div>
            <h1 style={{ marginTop: '12px' }}>Send Money to {c.name} from the USA</h1>
            <p style={{ marginTop: '16px', color: 'var(--muted)', fontSize: '1.05rem', lineHeight: 1.8, maxWidth: '58ch' }}>
              Send money from the United States to {c.name} with World Direct Link — a licensed U.S. money
              transmitter serving diaspora families since 1999. Your recipient in {c.name} can receive funds
              by {methods.join(', ')}.
            </p>
            <div style={{ marginTop: '28px', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              <ButtonPrimary href={`/find-an-agent?to=${encodeURIComponent(c.name)}`}>Find an agent to send</ButtonPrimary>
              <ButtonSecondary href="/agents/become-an-agent">Become an agent</ButtonSecondary>
            </div>
          </div>
          <div className="lg:justify-self-end">
            <SendMoneyWidget countries={widgetCountries} presetSlug={c.slug} />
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
        {c.payoutDetails?.mobileMoney?.length ? (
          <p style={{ marginTop: '20px', color: 'var(--muted)', fontSize: '0.9rem' }}>
            Mobile wallet partners in {c.name}: {c.payoutDetails.mobileMoney.join(', ')}.
          </p>
        ) : null}
      </Section>

      <Section>
        <SectionHeading title={`Sending money to ${c.name} — questions & answers`} />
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
        <SectionHeading title="Other countries we serve" subtitle="World Direct Link sends money from the USA to 190+ countries worldwide." />
        <div className="flex flex-wrap gap-2">
          {others.map((o) => (
            <Link
              key={o.slug}
              href={`/send-money/${o.slug}`}
              className="rounded-full border border-[#e4e9ef] bg-white px-4 py-2 text-sm font-medium text-ink hover:border-primary"
            >
              Send to {o.name}
            </Link>
          ))}
          <Link href="/send-money" className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
            View all countries →
          </Link>
        </div>
      </Section>

      <CtaBand
        heading={`Send money to ${c.name} today`}
        subtext="Find your nearest authorized World Direct Link agent, or partner with us to serve your community."
      >
        <ButtonOnDark href={`/find-an-agent?to=${encodeURIComponent(c.name)}`}>Find an agent</ButtonOnDark>
        <ButtonOnDark href={PORTAL_URL} external>Agent login</ButtonOnDark>
      </CtaBand>
    </>
  );
}
