import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Section, SectionHeading, CtaBand, ButtonOnDark, Breadcrumb } from '@/components/ui';
import SendMoneyWidget from '@/components/SendMoneyWidget';
import { PORTAL_URL } from '@/lib/site';
import { SITE_URL, jsonLdScript } from '@/lib/locations-seo';
import { getCorridors, payoutMethods, toWidgetCountries } from '@/lib/corridors';
import { getSendMoneyConfig } from '@/lib/send-money-config';
import { breadcrumbJsonLd } from '@/lib/seo-schema';
import { pageTitle } from '@/lib/cms';

export const metadata: Metadata = {
  title: pageTitle('Send Money Abroad from the USA | World Direct Link'),
  description:
    'Send money from the United States worldwide with World Direct Link, a licensed U.S. money transmitter (NMLS 1119263). Cash pickup, bank deposit, and mobile wallet payout. Choose your destination country.',
  alternates: { canonical: `${SITE_URL}/us/send-money` },
};

// Group countries by first letter for a scannable directory.
function groupByLetter<T extends { name: string }>(items: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const letter = item.name[0]?.toUpperCase() ?? '#';
    if (!groups.has(letter)) groups.set(letter, []);
    groups.get(letter)!.push(item);
  }
  return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]));
}

export default async function SendMoneyHub() {
  const [cfg, corridors] = await Promise.all([getSendMoneyConfig(), getCorridors()]);
  if (!cfg.enabled) notFound();
  const widgetCountries = toWidgetCountries(corridors);
  const groups = groupByLetter(corridors);

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Money transfer corridors from the USA',
    itemListElement: corridors.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: `Send money to ${c.name}`,
      url: `${SITE_URL}/us/send-money/${c.slug}`,
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(itemListJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbJsonLd([
        { name: 'Home', path: '/us' },
        { name: 'Send Money', path: '/us/send-money' },
      ])) }} />

      <Section>
        <Breadcrumb items={[{ label: 'Home', href: '/us' }, { label: 'Send Money' }]} />
        <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_minmax(320px,420px)]">
          <div>
            <div className="eyebrow"><span /><p>Money transfer from the USA</p></div>
            <h1 style={{ marginTop: '12px' }}>Send Money from the USA, Worldwide</h1>
            <p style={{ marginTop: '16px', color: 'var(--muted)', fontSize: '1.05rem', lineHeight: 1.8, maxWidth: '58ch' }}>
              World Direct Link is a licensed U.S. money transmitter (NMLS 1119263) helping diaspora
              families send money home since 1999. Choose a destination country to see how your recipient
              can be paid - cash pickup, bank deposit, or mobile wallet.
            </p>
          </div>
          <div className="lg:justify-self-end">
            <SendMoneyWidget countries={widgetCountries} transferTime={cfg.transferTime} feeNote={cfg.feeNote} appComingSoon={cfg.appComingSoon} />
          </div>
        </div>
      </Section>

      <Section muted>
        <SectionHeading title="Countries we send to" subtitle="Pick a country to see payout options and find an agent near you." />
        <div className="space-y-8">
          {groups.map(([letter, list]) => (
            <div key={letter}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--gold)', marginBottom: '12px' }}>{letter}</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/us/send-money/${c.slug}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#e4e9ef] bg-white px-4 py-3 hover:border-primary"
                  >
                    <span className="font-semibold text-ink">{c.name}</span>
                    <span className="text-[11px] text-ink/50">{payoutMethods(c).join(' · ')}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <CtaBand
        heading="Ready to send money home?"
        subtext="Find your nearest authorized World Direct Link agent, or partner with us to serve your community."
      >
        <ButtonOnDark href="/us/find-an-agent">Find an agent</ButtonOnDark>
        <ButtonOnDark href="/us/agents/become-an-agent">Become an agent</ButtonOnDark>
      </CtaBand>
    </>
  );
}
