import { payoutMethods } from '@/lib/network';
import JsonLd from '@/components/JsonLd';
import { routes, corridorPath, regionPath, absoluteUrl } from '@/lib/routes';
import { seoMetadata } from '@/lib/page-metadata';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Section, SectionHeading, CtaBand, ButtonPrimary, Breadcrumb, Card } from '@/components/ui';
import ProofBar from '@/components/ProofBar';
import { getCorridors } from '@/lib/corridors';
import { getSendMoneyConfig } from '@/lib/send-money-config';
import { breadcrumbJsonLd, faqJsonLd } from '@/lib/seo-schema';
import { REGION_PAGES, regionCorridors, type RegionPageSlug } from '@/lib/regions';
import { company } from '@/lib/company';

// Regional landing page (e.g. /send-money/east-africa): every corridor we serve
// in the region, with its payout methods. Built only from the network map, so
// it never lists a country we don't pay out to.

export async function regionMetadata(slug: RegionPageSlug): Promise<Metadata> {
  const region = REGION_PAGES[slug];
  const list = regionCorridors(slug, await getCorridors());
  const named = list.slice(0, 4).map((c) => c.name).join(', ');
  const title = `Send Money to ${region.name} from the USA`;
  const description = `Send money from the United States to ${named}${list.length > 4 ? ' and more' : ''} with World Direct Link, a licensed U.S. money transmitter (NMLS ${company.nmls}) serving customers since ${company.foundedYear}. Cash pickup, bank deposit and mobile wallet payout.`;
  return seoMetadata({ path: regionPath(slug), title, description });
}

export default async function RegionPage({ slug }: { slug: RegionPageSlug }) {
  const [cfg, all] = await Promise.all([getSendMoneyConfig(), getCorridors()]);
  const region = REGION_PAGES[slug];
  const list = regionCorridors(slug, all);
  if (!cfg.enabled || list.length === 0) notFound();

  const methods = Array.from(new Set(list.flatMap((c) => payoutMethods(c))));
  const faqs = [
    {
      q: `Which countries in ${region.name} can I send money to?`,
      a: `From the USA, World Direct Link sends money to ${list.map((c) => c.name).join(', ')}.`,
    },
    {
      q: `How do recipients in ${region.name} receive money?`,
      a: `Depending on the country and payout partner: ${methods.join(', ')}. Each country page lists the methods available there.`,
    },
    {
      q: `How do I send money to ${region.name}?`,
      a: `Visit an authorized World Direct Link agent in the United States with a valid photo ID and your recipient's details. The agent discloses the fees and the amount your recipient will receive before you pay.`,
    },
    {
      q: 'Is World Direct Link licensed?',
      a: `Yes. World Direct Link, Corp. is a FinCEN-registered Money Services Business and state-licensed money transmitter (NMLS ID ${company.nmls}), serving families since ${company.foundedYear}.`,
    },
  ];
  const path = regionPath(slug);

  return (
    <>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `Send money to ${region.name} from the USA`,
        itemListElement: list.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: `Send money to ${c.name}`, url: absoluteUrl(corridorPath(c.slug)) })),
      }} />
      <JsonLd data={faqJsonLd(faqs)} />
      <JsonLd data={breadcrumbJsonLd([
        { name: 'Home', path: routes.home.path },
        { name: 'Send Money', path: routes.sendMoney.path },
        { name: region.name, path },
      ])} />

      <Section>
        <Breadcrumb items={[{ label: 'Home', href: routes.home.path }, { label: 'Send Money', href: routes.sendMoney.path }, { label: region.name }]} />
        <div className="eyebrow"><span /><p>USA → {region.name}</p></div>
        <h1 className="page-title">Send Money to {region.name} from the USA</h1>
        <p style={{ marginTop: '16px', color: 'var(--muted)', fontSize: '1.05rem', lineHeight: 1.8, maxWidth: '62ch' }}>
          {region.intro} Send in person at an authorized agent; your recipient is paid by {methods.join(', ').toLowerCase()},
          depending on the country.
        </p>
      </Section>

      <ProofBar />
      <Section muted>
        <SectionHeading title={`Countries we send to in ${region.name}`} subtitle="Choose a country for payout options and to find an agent near you." />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => (
            <Link
              prefetch={false}
              key={c.slug}
              href={corridorPath(c.slug)}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#e4e9ef] bg-white px-4 py-3 hover:border-primary"
            >
              <span className="font-semibold text-ink">Send money to {c.name}</span>
              <span className="text-[11px] text-ink/50">{payoutMethods(c).join(' · ')}</span>
            </Link>
          ))}
        </div>
      </Section>

      <Section>
        <SectionHeading title={`Sending money to ${region.name} - questions & answers`} />
        <div className="grid gap-4 md:grid-cols-2">
          {faqs.map((f) => (
            <Card key={f.q} title={f.q}>{f.a}</Card>
          ))}
        </div>
      </Section>

      <CtaBand heading={`Send money to ${region.name} today`} subtext="Find your nearest authorized World Direct Link agent.">
        <ButtonPrimary href={routes.findAgent.path}>Find an Agent</ButtonPrimary>
        {slug === 'east-africa' ? (
          <ButtonPrimary href={regionPath('africa')}>All of Africa</ButtonPrimary>
        ) : (
          <ButtonPrimary href={regionPath('east-africa')}>East Africa</ButtonPrimary>
        )}
      </CtaBand>
    </>
  );
}
