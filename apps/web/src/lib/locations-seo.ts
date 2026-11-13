// Location SEO helpers: corridor/keyword constants and schema.org JSON-LD
// builders for the public "Find an Agent" map and per-location pages.
//
// Goal: make every public location unambiguously a "World Direct Link, Corp."
// money-transmission location to Google / Apple / Bing, and surface the markets
// customers actually search for (Somalia, Ethiopia, the wider Horn of Africa,
// all of Africa, and the Middle East) WITHOUT keyword-stuffing or naming
// competitors (which violates map-listing policies and trademark law).

import { company } from './company';
import { organizationRef, usCountryCode } from './seo-schema';
import { absoluteUrl, agentLocationPath } from './routes';
import { locationSlug, type AgentLocation } from './agents';


// Services offered at every location - used in copy and JSON-LD serviceType.
export const MONEY_SERVICES = [
  'Money transmission',
  'International money transfer',
  'Remittance services',
  'Cash pickup',
  'Bank deposit transfer',
  'Mobile wallet payout',
  'Bill payment',
] as const;

// Corridors highlighted in page copy. Specific, high-intent markets first.
export const FEATURED_CORRIDORS = [
  'Somalia',
  'Ethiopia',
  'Kenya',
  'Djibouti',
  'Eritrea',
  'Somaliland (Hargeisa)',
  'Sudan',
  'South Sudan',
  'Uganda',
  'Tanzania',
] as const;

// areaServed for structured data: all of Africa + the Middle East. Keeping the
// list explicit (rather than "Africa") helps engines match country-level intent.
const AFRICA_COUNTRIES = [
  'Algeria', 'Angola', 'Benin', 'Botswana', 'Burkina Faso', 'Burundi', 'Cabo Verde',
  'Cameroon', 'Central African Republic', 'Chad', 'Comoros', 'Democratic Republic of the Congo',
  'Republic of the Congo', "Côte d'Ivoire", 'Djibouti', 'Egypt', 'Equatorial Guinea',
  'Eritrea', 'Eswatini', 'Ethiopia', 'Gabon', 'Gambia', 'Ghana', 'Guinea', 'Guinea-Bissau',
  'Kenya', 'Lesotho', 'Liberia', 'Libya', 'Madagascar', 'Malawi', 'Mali', 'Mauritania',
  'Mauritius', 'Morocco', 'Mozambique', 'Namibia', 'Niger', 'Nigeria', 'Rwanda',
  'São Tomé and Príncipe', 'Senegal', 'Seychelles', 'Sierra Leone', 'Somalia', 'South Africa',
  'South Sudan', 'Sudan', 'Tanzania', 'Togo', 'Tunisia', 'Uganda', 'Zambia', 'Zimbabwe',
] as const;

const MIDDLE_EAST_COUNTRIES = [
  'Bahrain', 'Cyprus', 'Egypt', 'Iran', 'Iraq', 'Israel', 'Jordan', 'Kuwait', 'Lebanon',
  'Oman', 'Palestine', 'Qatar', 'Saudi Arabia', 'Syria', 'Turkey', 'United Arab Emirates', 'Yemen',
] as const;

// De-duplicated union (Egypt appears in both regions) for areaServed.
const SERVED_COUNTRIES = Array.from(
  new Set<string>([...AFRICA_COUNTRIES, ...MIDDLE_EAST_COUNTRIES]),
);

export function locationDisplayName(loc: Pick<AgentLocation, 'businessName' | 'city' | 'state'>): string {
  const place = [loc.city, loc.state].filter(Boolean).join(', ');
  if (loc.businessName) return `${loc.businessName}${place ? ` - ${place}` : ''}`;
  return place || 'World Direct Link Agent';
}

export function fullAddress(loc: AgentLocation): string {
  return [loc.addressLine, loc.city, loc.state, loc.zip].filter(Boolean).join(', ');
}

const areaServed = SERVED_COUNTRIES.map((name) => ({ '@type': 'Country', name }));

const postalAddress = (loc: AgentLocation) => ({
  '@type': 'PostalAddress',
  streetAddress: loc.addressLine || undefined,
  addressLocality: loc.city || undefined,
  addressRegion: loc.state || undefined,
  postalCode: loc.zip || undefined,
  addressCountry: usCountryCode(loc.country),
});

// Per-location FinancialService node.
export function locationJsonLd(loc: AgentLocation, canonicalUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FinancialService',
    '@id': `${canonicalUrl}#location`,
    name: locationDisplayName(loc),
    description:
      `${company.legalName} authorized money-transmission location` +
      `${loc.city ? ` in ${loc.city}${loc.state ? `, ${loc.state}` : ''}` : ''}. ` +
      `Send money to Somalia, Ethiopia, the Horn of Africa, and other countries across Africa and the Middle East - ` +
      `international money transfer, remittance, cash pickup, bank deposit and mobile wallet payout.`,
    url: canonicalUrl,
    telephone: loc.publicPhone || company.tollFree,
    address: postalAddress(loc),
    geo: { '@type': 'GeoCoordinates', latitude: loc.latitude, longitude: loc.longitude },
    serviceType: [...MONEY_SERVICES],
    areaServed,
    parentOrganization: organizationRef,
  };
}

/** The agent locations listed on a page (the Find an Agent index, or one state's page). */
export function networkJsonLd(locations: AgentLocation[], pageUrl: string, name = `${company.legalName} authorized agent locations`) {
  const listed = locations.slice(0, 100);
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    url: pageUrl,
    numberOfItems: listed.length,
    itemListElement: listed.map((loc, i) => {
      const url = absoluteUrl(agentLocationPath(locationSlug(loc)));
      return {
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'FinancialService',
          '@id': `${url}#location`,
          name: locationDisplayName(loc),
          url,
          telephone: loc.publicPhone || undefined,
          address: postalAddress(loc),
          parentOrganization: organizationRef,
        },
      };
    }),
  };
}
