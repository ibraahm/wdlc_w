import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  PageHero,
  Section,
  Breadcrumb,
  FactTable,
  Checklist,
  Callout,
  ButtonPrimary,
  ButtonSecondary,
} from '@/components/ui';
import { company } from '@/lib/site';
import { getAgentLocations, getAgentLocationBySlug, locationSlug, type AgentLocation } from '@/lib/agents';
import {
  SITE_URL,
  MONEY_SERVICES,
  locationDisplayName,
  fullAddress,
  locationJsonLd,
  jsonLdScript,
} from '@/lib/locations-seo';
import { getCorridors } from '@/lib/corridors';
import { regionCorridors } from '@/lib/regions';

// New locations appear without a redeploy; pages are revalidated periodically.
export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  const locations = await getAgentLocations();
  return locations.map((loc) => ({ slug: locationSlug(loc) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const loc = await getAgentLocationBySlug(slug);
  if (!loc) return { title: 'Location not found | World Direct Link' };

  const place = [loc.city, loc.state].filter(Boolean).join(', ');
  const title = `${locationDisplayName(loc)} | World Direct Link, Corp. Money Transfer`;
  const description =
    `Send money to Somalia, Kenya, Africa and the Middle East from ${place || 'this location'}. ` +
    `World Direct Link, Corp. authorized money-transmission agent - international money transfer, ` +
    `remittance, cash pickup, bank deposit and mobile wallet payout.`;
  const url = `${SITE_URL}/us/find-an-agent/${slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website' },
  };
}

function mapsLinks(loc: AgentLocation) {
  const q = encodeURIComponent(`${loc.businessName ?? 'World Direct Link'} ${fullAddress(loc)}`);
  const ll = `${loc.latitude},${loc.longitude}`;
  return {
    google: `https://www.google.com/maps/search/?api=1&query=${q}`,
    apple: `https://maps.apple.com/?q=${q}&ll=${ll}`,
    bing: `https://www.bing.com/maps?q=${q}&cp=${loc.latitude}~${loc.longitude}&lvl=15`,
  };
}

export default async function LocationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [loc, corridors] = await Promise.all([getAgentLocationBySlug(slug), getCorridors()]);
  if (!loc) notFound();

  const place = [loc.city, loc.state].filter(Boolean).join(', ');
  const url = `${SITE_URL}/us/find-an-agent/${slug}`;
  const links = mapsLinks(loc);
  // Destinations named on a location page come from the live network map, so
  // a suspended corridor disappears here the day it is removed in admin.
  const featured = regionCorridors('east-africa', corridors).slice(0, 8);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(locationJsonLd(loc, url)) }}
      />

      <PageHero
        eyebrow="World Direct Link, Corp. - Authorized Money Transmission Location"
        title={loc.businessName ?? `World Direct Link Agent - ${place}`}
        subtitle={`Send money to Somalia, Kenya, across Africa and the Middle East from ${place || 'this location'}.`}
      />

      <Section>
        <Breadcrumb
          items={[
            { label: 'Home', href: '/us' },
            { label: 'Find an Agent', href: '/us/find-an-agent' },
            { label: locationDisplayName(loc) },
          ]}
        />

        <p>
          This is an authorized <strong>{company.legalName}</strong> agent location offering licensed
          money-transmission services{place ? ` in ${place}` : ''}. Visit us to send money to Somalia,
          Kenya, the Horn of Africa, and other countries across Africa and the Middle East - with cash pickup, bank
          deposit and mobile wallet payout options.
        </p>

        <FactTable
          rows={[
            { label: 'Location', value: locationDisplayName(loc) },
            { label: 'Address', value: fullAddress(loc) || 'Not listed' },
            {
              label: 'Phone',
              value: loc.publicPhone ? (
                <a href={`tel:${loc.publicPhone}`}>{loc.publicPhone}</a>
              ) : (
                <a href={`tel:${company.tollFree}`}>{company.tollFree} (toll-free)</a>
              ),
            },
            { label: 'Operated by', value: `${company.legalName} · NMLS ID ${company.nmls}` },
          ]}
        />

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1rem' }}>
          <ButtonPrimary href={links.google} external>Directions (Google Maps)</ButtonPrimary>
          <ButtonSecondary href={links.apple} external>Apple Maps</ButtonSecondary>
          <ButtonSecondary href={links.bing} external>Bing Maps</ButtonSecondary>
        </div>
      </Section>

      <Section>
        <h2>Services at this location</h2>
        <Checklist items={MONEY_SERVICES.map((s) => s)} />

        <h2 style={{ marginTop: '2rem' }}>Popular money transfer destinations</h2>
        <p>
          Customers near {place || 'this location'} use {company.shortName} to send money to:
        </p>
        {featured.length > 0 && <Checklist items={featured.map((c) => `Send money to ${c.name}`)} />}
        <p>…and to the rest of Africa and the Middle East. <Link href="/us/send-money">See every destination</Link>.</p>
      </Section>

      <Section>
        <Callout variant="info">
          {company.legalName} is licensed as a money transmitter and is a FinCEN-registered Money
          Services Business (NMLS ID {company.nmls}). Money transmission is offered only where the
          company holds an active license. Verify license status at nmlsconsumeraccess.org. For help
          with a transaction, call {company.tollFree}.
        </Callout>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1rem' }}>
          <ButtonSecondary href="/us/find-an-agent">← All locations</ButtonSecondary>
        </div>
      </Section>
    </>
  );
}
