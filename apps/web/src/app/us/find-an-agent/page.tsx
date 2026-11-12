import { routes, corridorPath, agentStatePath, agentLocationPath, absoluteUrl } from '@/lib/routes';
import Link from 'next/link';
import { PageHero, Section, Callout, CtaBand, ButtonPrimary } from '@/components/ui';
import ProofBar from '@/components/ProofBar';
import { getAgentLocations, locationSlug } from '@/lib/agents';
import AgentLocator from '@/components/AgentLocator';
import { locationDisplayName, fullAddress, networkJsonLd, jsonLdScript } from '@/lib/locations-seo';
import { getCorridors, payoutMethods } from '@/lib/corridors';
import { usState, type UsState } from '@/lib/us-states';

export const metadata = {
  title: 'Find a Money Transfer Agent Near You | Send Money to Somalia, Kenya & Africa | World Direct Link',
  description:
    'Find a World Direct Link, Corp. authorized money-transmission agent near you. Send money to Somalia, Kenya, across Africa and the Middle East - cash pickup, bank deposit and mobile wallet payout.',
  // The ?to=/?payout= params are user-flow context, not distinct pages - point
  // every variant at the clean URL so crawlers don't index duplicates.
  alternates: { canonical: absoluteUrl(routes.findAgent.path) },
};

export default async function FindAnAgentPage({
  searchParams,
}: {
  searchParams?: { to?: string; payout?: string; q?: string };
}) {
  const [agents, corridors] = await Promise.all([getAgentLocations(), getCorridors()]);

  // Carry the corridor context from the Send Money widget. Validate the
  // destination against the real network map (so only genuine corridors echo),
  // and only surface a payout method the destination actually supports.
  const toParam = searchParams?.to?.trim();
  const destination = toParam
    ? corridors.find((c) => c.name.toLowerCase() === toParam.toLowerCase())
    : undefined;
  const payoutParam = searchParams?.payout?.trim();
  const destMethods = destination ? payoutMethods(destination) : [];
  const chosenPayout = payoutParam && destMethods.includes(payoutParam) ? payoutParam : undefined;
  // Free-text place search carried from the homepage locator (city, state or ZIP).
  const placeQuery = (searchParams?.q ?? '').trim().slice(0, 80);

  // States with agents, for the per-state pages.
  const stateCounts = new Map<string, [UsState, number]>();
  for (const a of agents) {
    const st = usState(a.state);
    if (st) stateCounts.set(st.code, [st, (stateCounts.get(st.code)?.[1] ?? 0) + 1]);
  }
  const states = Array.from(stateCounts.values()).sort((a, b) => a[0].name.localeCompare(b[0].name));

  return (
    <>
      {agents.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLdScript(networkJsonLd(agents, absoluteUrl(routes.findAgent.path))),
          }}
        />
      )}

      <PageHero
        eyebrow="World Direct Link, Corp. - Money Transmission Locations"
        title={destination ? `Find an Agent to Send to ${destination.name}` : placeQuery ? `Agents near ${placeQuery}` : 'Find an Agent'}
        subtitle="Locate an authorized World Direct Link money-transmission location to send money to Somalia, Kenya, across Africa and the Middle East. Search the map or browse the network list."
      />
      <ProofBar />

      {destination && (
        <Section>
          <Callout variant="gold">
            You&rsquo;re sending to <strong>{destination.name}</strong>
            {chosenPayout ? <> by <strong>{chosenPayout}</strong></> : null}. Find your nearest authorized
            World Direct Link agent below to start your transfer - {destMethods.join(', ')} available for{' '}
            {destination.name}.{' '}
            <Link href={corridorPath(destination.slug)} style={{ fontWeight: 600, textDecoration: 'underline' }}>
              Back to {destination.name} details
            </Link>
            .
          </Callout>
        </Section>
      )}

      <Section>
        {agents.length === 0 ? (
          <Callout variant="info">
            Agent locations are being added. Please check back soon, or contact us for the nearest
            authorized delegate.
          </Callout>
        ) : (
          <AgentLocator agents={agents} initialQuery={placeQuery} />
        )}
      </Section>

      {states.length > 0 && (
        <Section>
          <h2>Browse by state</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {states.map(([st, n]) => (
              <Link key={st.code} href={agentStatePath(st.slug)} className="rounded-full border border-[#e4e9ef] bg-white px-4 py-1.5 text-sm font-semibold text-ink hover:border-primary">
                {st.name} <span className="text-ink/50">({n})</span>
              </Link>
            ))}
          </div>
        </Section>
      )}

      {agents.length > 0 && (
        <Section>
          <h2>All money transmission locations</h2>
          <p>Browse every authorized {`World Direct Link, Corp.`} location and view directions, hours and services:</p>
          <ul className="location-index">
            {agents.map((a) => (
              <li key={a.id}>
                <Link href={agentLocationPath(locationSlug(a))}>{locationDisplayName(a)}</Link>
                {fullAddress(a) ? <span> - {fullAddress(a)}</span> : null}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <CtaBand heading="Want to join our authorized delegate network?">
        <ButtonPrimary href={routes.becomeAgent.path}>Become an Agent</ButtonPrimary>
      </CtaBand>
    </>
  );
}
