import { routes, corridorPath, regionPath, agentStatePath, agentLocationPath, absoluteUrl, SITE_URL } from '@/lib/routes';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Section, SectionHeading, CtaBand, ButtonPrimary, Breadcrumb } from '@/components/ui';
import { getAgentLocations, locationSlug, type AgentLocation } from '@/lib/agents';
import { locationDisplayName, fullAddress, networkJsonLd, jsonLdScript } from '@/lib/locations-seo';
import { breadcrumbJsonLd } from '@/lib/seo-schema';
import { getCorridors } from '@/lib/corridors';
import { getSendMoneyConfig } from '@/lib/send-money-config';
import { regionCorridors } from '@/lib/regions';
import { usState } from '@/lib/us-states';

// One page per US state that has at least one agent: "send money from
// Minnesota to Somalia" style searches land on the agents in that state.

async function agentsIn(slug: string) {
  const st = usState(slug);
  if (!st || st.slug !== slug) return null;
  const agents = (await getAgentLocations()).filter((a) => usState(a.state)?.code === st.code);
  return agents.length ? { st, agents } : null;
}

export async function generateStaticParams() {
  const slugs = new Set((await getAgentLocations()).map((a) => usState(a.state)?.slug).filter(Boolean) as string[]);
  return Array.from(slugs).map((state) => ({ state }));
}

export async function generateMetadata({ params }: { params: { state: string } }): Promise<Metadata> {
  const found = await agentsIn(params.state);
  if (!found) return { title: 'Agent locations | World Direct Link' };
  const { st, agents } = found;
  const cities = Array.from(new Set(agents.map((a) => a.city).filter(Boolean))).slice(0, 3).join(', ');
  const title = `Money Transfer Agents in ${st.name} | Send Money to Somalia, Kenya & Africa | World Direct Link`;
  const description = `${agents.length} World Direct Link agent location${agents.length === 1 ? '' : 's'} in ${st.name}${cities ? ` (${cities})` : ''}. Send money from ${st.name} to Somalia, Kenya, East Africa and worldwide with a licensed money transmitter (NMLS 1119263).`;
  const url = absoluteUrl(agentStatePath(st.slug));
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: 'website' } };
}

export default async function StateAgentsPage({ params }: { params: { state: string } }) {
  const found = await agentsIn(params.state);
  if (!found) notFound();
  const { st, agents } = found;
  const [cfg, corridors] = await Promise.all([getSendMoneyConfig(), getCorridors()]);
  const keyCorridors = cfg.enabled ? regionCorridors('east-africa', corridors).slice(0, 6) : [];

  // Group by city, cities alphabetically.
  const byCity = new Map<string, AgentLocation[]>();
  for (const a of agents) {
    const city = a.city || 'Other';
    byCity.set(city, [...(byCity.get(city) ?? []), a]);
  }
  const cities = Array.from(byCity.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  const path = agentStatePath(st.slug);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(networkJsonLd(agents, `${SITE_URL}${path}`)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbJsonLd([
        { name: 'Home', path: routes.home.path },
        { name: 'Find an Agent', path: routes.findAgent.path },
        { name: st.name, path },
      ])) }} />

      <Section>
        <Breadcrumb items={[{ label: 'Home', href: routes.home.path }, { label: 'Find an Agent', href: routes.findAgent.path }, { label: st.name }]} />
        <div className="eyebrow"><span /><p>{st.name}</p></div>
        <h1 className="page-title">Money Transfer Agents in {st.name}</h1>
        <p style={{ marginTop: '16px', color: 'var(--muted)', fontSize: '1.05rem', lineHeight: 1.8, maxWidth: '62ch' }}>
          Send money from {st.name} to Somalia, Kenya, East Africa and worldwide at {agents.length === 1 ? 'an' : agents.length}{' '}
          authorized World Direct Link agent location{agents.length === 1 ? '' : 's'}. Bring a valid photo ID and your
          recipient&apos;s details; the agent discloses fees and the amount received before you pay.
        </p>
      </Section>

      <Section muted>
        <SectionHeading title={`Locations in ${st.name}`} />
        <div className="space-y-8">
          {cities.map(([city, list]) => (
            <div key={city}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--navy)', marginBottom: '10px' }}>{city}</h2>
              <ul className="location-index">
                {list.map((a) => (
                  <li key={a.id}>
                    <Link href={agentLocationPath(locationSlug(a))}>{locationDisplayName(a)}</Link>
                    {fullAddress(a) ? <span> - {fullAddress(a)}</span> : null}
                    {a.publicPhone ? <span> · <a href={`tel:${a.publicPhone}`}>{a.publicPhone}</a></span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      {keyCorridors.length > 0 && (
        <Section>
          <SectionHeading title={`Send money from ${st.name} to`} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {keyCorridors.map((c) => (
              <Link key={c.slug} href={corridorPath(c.slug)} className="rounded-xl border border-[#e4e9ef] bg-white px-4 py-3 font-semibold text-ink hover:border-primary">
                {c.name}
              </Link>
            ))}
            <Link href={regionPath('africa')} className="rounded-xl border border-[#e4e9ef] bg-white px-4 py-3 font-semibold text-ink hover:border-primary">
              All of Africa
            </Link>
          </div>
        </Section>
      )}

      <CtaBand heading="Don't see a location near you?">
        <ButtonPrimary href={routes.findAgent.path}>Search the map</ButtonPrimary>
        <ButtonPrimary href={routes.becomeAgent.path}>Become an Agent</ButtonPrimary>
      </CtaBand>
    </>
  );
}
