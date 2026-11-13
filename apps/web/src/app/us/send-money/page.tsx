import { payoutMethods } from '@/lib/network';
import JsonLd from '@/components/JsonLd';
import { company } from '@/lib/company';
import { seoMetadata } from '@/lib/page-metadata';
import { routes, corridorPath, regionPath, absoluteUrl } from '@/lib/routes';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Section, SectionHeading, CtaBand, ButtonPrimary, Breadcrumb, Callout, Checklist } from '@/components/ui';
import ProofBar from '@/components/ProofBar';
import SendMoneyWidget from '@/components/SendMoneyWidget';
import { getCorridors, toWidgetCountries } from '@/lib/corridors';
import { getSendMoneyConfig } from '@/lib/send-money-config';
import { breadcrumbJsonLd } from '@/lib/seo-schema';
import { groupByRegion, type RegionKey } from '@/lib/regions';

export const metadata: Metadata = seoMetadata({
  path: routes.sendMoney.path,
  title: 'Send Money to Somalia, Kenya, Africa & Worldwide from the USA',
  description:
    `Send money from the United States to Somalia, Kenya, East Africa and worldwide with World Direct Link, a licensed U.S. money transmitter (NMLS ${company.nmls}). Cash pickup, bank deposit, and mobile wallet payout. Choose your destination country.`,
});

// Regions with their own landing page (linked from the group heading).
const REGION_LINKS: Partial<Record<RegionKey, { href: string; label: string }>> = {
  'east-africa': { href: regionPath('east-africa'), label: 'All of East Africa' },
  africa: { href: regionPath('africa'), label: 'All of Africa' },
};

// How sending works - formerly its own page (/services/send-money, now
// redirected here). Shown even when the widget/corridor pages are switched off
// in admin, so the "Send Money" menu link never leads to a 404.
function HowSendingWorks() {
  return (
    <Section muted>
      <SectionHeading
        title="How sending works"
        subtitle="Send money in person at any authorized World Direct Link agent. Bring a valid government-issued photo ID and your recipient's details, and our agent will help you complete the transfer. We accept cash, cashier's check, or personal check (at the agent's discretion)."
      />
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <h3 style={{ fontWeight: 700, color: 'var(--navy)', marginBottom: '14px' }}>What you&apos;ll need</h3>
          <Checklist
            items={[
              'Valid government-issued photo ID',
              "Recipient's full name and location/contact details",
              'The amount you wish to send',
            ]}
          />
        </div>
        <div className="space-y-4">
          <Callout variant="info">
            Before you pay, your agent will disclose all fees and the total your recipient will receive.
          </Callout>
          <Callout variant="info">
            Recipients may receive less due to fees charged by the recipient&apos;s bank and foreign taxes, as
            disclosed on your receipt.
          </Callout>
        </div>
      </div>
    </Section>
  );
}

export default async function SendMoneyHub() {
  const [cfg, corridors] = await Promise.all([getSendMoneyConfig(), getCorridors()]);
  const enabled = cfg.enabled;
  const widgetCountries = toWidgetCountries(corridors);
  const groups = groupByRegion(corridors);

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Money transfer corridors from the USA',
    itemListElement: corridors.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: `Send money to ${c.name}`,
      url: absoluteUrl(corridorPath(c.slug)),
    })),
  };

  return (
    <>
      {enabled && <JsonLd data={itemListJsonLd} />}
      <JsonLd data={breadcrumbJsonLd([
        { name: 'Home', path: routes.home.path },
        { name: 'Send Money', path: routes.sendMoney.path },
      ])} />

      <Section>
        <Breadcrumb items={[{ label: 'Home', href: routes.home.path }, { label: 'Send Money' }]} />
        <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_minmax(320px,420px)]">
          <div>
            <div className="eyebrow"><span /><p>Money transfer from the USA</p></div>
            <h1 className="page-title">Send Money from the USA, Worldwide</h1>
            <p style={{ marginTop: '16px', color: 'var(--muted)', fontSize: '1.05rem', lineHeight: 1.8, maxWidth: '58ch' }}>
              World Direct Link is a licensed U.S. money transmitter (NMLS {company.nmls}) helping
              {`families send money home since ${company.foundedYear}.`}{' '}
              {enabled
                ? 'Choose a destination country to see how your recipient can be paid - cash pickup, bank deposit, or mobile wallet.'
                : 'Visit any authorized agent to start a transfer - cash pickup, bank deposit, or mobile wallet payout.'}
            </p>
          </div>
          {enabled && (
            <div className="lg:justify-self-end">
              <SendMoneyWidget countries={widgetCountries} transferTime={cfg.transferTime} feeNote={cfg.feeNote} />
            </div>
          )}
        </div>
      </Section>

      <ProofBar />
      <HowSendingWorks />

      {enabled && (
      <Section>
        <SectionHeading title="Countries we send to" subtitle="Pick a country to see payout options and find an agent near you." />
        <div className="space-y-8">
          {groups.map(({ key, label, items }) => (
            <div key={key}>
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--gold)' }}>{label}</h2>
                {REGION_LINKS[key] && (
                  <Link href={REGION_LINKS[key]!.href} className="text-sm font-semibold text-primary hover:underline">
                    {REGION_LINKS[key]!.label} →
                  </Link>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((c) => (
                  <Link
                    prefetch={false}
                    key={c.slug}
                    href={corridorPath(c.slug)}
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
      )}

      <CtaBand
        heading="Ready to send money home?"
        subtext="Find your nearest authorized World Direct Link agent, or partner with us to serve your community."
      >
        <ButtonPrimary href={routes.findAgent.path}>Find an agent</ButtonPrimary>
        <ButtonPrimary href={routes.becomeAgent.path}>Become an agent</ButtonPrimary>
      </CtaBand>
    </>
  );
}
