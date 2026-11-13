import { fetchJson } from './backend';

export type AgentLocation = {
  id: string;
  businessName: string | null;
  addressLine: string | null;
  city: string | null;
  state: string | null;
  zip: string | null;
  country: string | null;
  publicPhone: string | null;
  latitude: number;
  longitude: number;
};

export function getAgentLocations(): Promise<AgentLocation[]> {
  return fetchJson<AgentLocation[]>('/agents/locations', { fallback: [], revalidate: 120 });
}

function slugifyPart(s: string | null | undefined): string {
  return (s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Stable, human-readable, collision-proof slug for a location's public page.
// The id suffix guarantees uniqueness even when two agents share a city/name.
export function locationSlug(loc: AgentLocation): string {
  const base = [loc.businessName, loc.city, loc.state].map(slugifyPart).filter(Boolean).join('-');
  const suffix = loc.id.slice(-6).toLowerCase();
  return base ? `${base}-${suffix}` : `location-${suffix}`;
}

export async function getAgentLocationBySlug(slug: string): Promise<AgentLocation | null> {
  const all = await getAgentLocations();
  return all.find((loc) => locationSlug(loc) === slug) ?? null;
}
