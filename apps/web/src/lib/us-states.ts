// US states (and DC) for the per-state agent pages. Agent locations may store
// the state as a postal code ("MN") or a full name ("Minnesota").
const STATES: [string, string][] = [
  ['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'], ['CA', 'California'],
  ['CO', 'Colorado'], ['CT', 'Connecticut'], ['DE', 'Delaware'], ['DC', 'District of Columbia'],
  ['FL', 'Florida'], ['GA', 'Georgia'], ['HI', 'Hawaii'], ['ID', 'Idaho'], ['IL', 'Illinois'],
  ['IN', 'Indiana'], ['IA', 'Iowa'], ['KS', 'Kansas'], ['KY', 'Kentucky'], ['LA', 'Louisiana'],
  ['ME', 'Maine'], ['MD', 'Maryland'], ['MA', 'Massachusetts'], ['MI', 'Michigan'], ['MN', 'Minnesota'],
  ['MS', 'Mississippi'], ['MO', 'Missouri'], ['MT', 'Montana'], ['NE', 'Nebraska'], ['NV', 'Nevada'],
  ['NH', 'New Hampshire'], ['NJ', 'New Jersey'], ['NM', 'New Mexico'], ['NY', 'New York'],
  ['NC', 'North Carolina'], ['ND', 'North Dakota'], ['OH', 'Ohio'], ['OK', 'Oklahoma'], ['OR', 'Oregon'],
  ['PA', 'Pennsylvania'], ['RI', 'Rhode Island'], ['SC', 'South Carolina'], ['SD', 'South Dakota'],
  ['TN', 'Tennessee'], ['TX', 'Texas'], ['UT', 'Utah'], ['VT', 'Vermont'], ['VA', 'Virginia'],
  ['WA', 'Washington'], ['WV', 'West Virginia'], ['WI', 'Wisconsin'], ['WY', 'Wyoming'],
];

export type UsState = { code: string; name: string; slug: string };

/** URL- and anchor-safe form of a state name ("New York" -> "new-york"). */
export const stateSlug = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '-');
const BY_KEY = new Map<string, UsState>();
for (const [code, name] of STATES) {
  const st = { code, name, slug: stateSlug(name) };
  BY_KEY.set(code.toLowerCase(), st);
  BY_KEY.set(name.toLowerCase(), st);
  BY_KEY.set(st.slug, st);
}

/** The state for a stored value or URL slug ("MN", "Minnesota", "minnesota"). */
export function usState(value: string | null | undefined): UsState | null {
  return value ? BY_KEY.get(value.trim().toLowerCase()) ?? null : null;
}
