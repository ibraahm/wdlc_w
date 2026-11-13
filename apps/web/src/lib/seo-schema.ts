import { SITE_URL } from './routes';
import { company, NMLS_RECORD_URL } from './company';

// Structured data built only from the company facts in company.ts. The company
// is described once, by organizationJsonLd(), which the root layout puts on
// every page; every other node points at it with organizationRef.

const ORGANIZATION_ID = `${SITE_URL}/#organization`;

/** Reference to the Organization node, for publisher / provider / parentOrganization. */
export const organizationRef = { '@id': ORGANIZATION_ID } as const;

// Phone in E.164 for schema (tel:+1XXXXXXXXXX).
function e164(number: string): string {
  const digits = number.replace(/\D/g, '');
  return digits.length === 10 ? `+1${digits}` : `+${digits}`;
}

/** ISO 3166-1 alpha-2 code for a U.S. address, however the record spells the country. */
export function usCountryCode(country?: string | null): string {
  const c = (country ?? '').trim();
  return !c || /^(us|usa|u\.s\.a?\.?|united states( of america)?)$/i.test(c) ? 'US' : c;
}

/**
 * The one definition of the company.
 * `profiles` are the official social profile URLs (see lib/social.ts).
 */
export function organizationJsonLd(profiles: string[] = []) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FinancialService',
    '@id': ORGANIZATION_ID,
    name: company.legalName,
    legalName: company.legalName,
    alternateName: company.shortName,
    description:
      `${company.legalName} is a licensed money transmitter and FinCEN-registered ` +
      'Money Services Business offering international money transfer and remittance to Somalia, ' +
      'Kenya, East Africa and the Horn of Africa, and other countries across Africa and the Middle East through a network of ' +
      'authorized agent locations across the United States.',
    url: SITE_URL,
    logo: `${SITE_URL}/opengraph-image`,
    image: `${SITE_URL}/opengraph-image`,
    slogan: company.tagline,
    email: company.email,
    telephone: e164(company.tollFree),
    foundingDate: company.founded,
    address: {
      '@type': 'PostalAddress',
      streetAddress: company.address.line1,
      addressLocality: company.address.city,
      addressRegion: company.address.state,
      postalCode: company.address.zip,
      addressCountry: 'US',
    },
    areaServed: { '@type': 'Country', name: 'United States' },
    identifier: { '@type': 'PropertyValue', propertyID: 'NMLS', value: company.nmls },
    sameAs: [NMLS_RECORD_URL, ...profiles],
  };
}

/** WebSite node, published by the organization. */
export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: SITE_URL,
    name: company.legalName,
    alternateName: company.shortName,
    publisher: organizationRef,
  };
}

/** FAQPage for a list of questions and answers (rich-result eligible). */
export function faqJsonLd(faqs: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

/** BreadcrumbList from an ordered list of crumbs. */
export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: `${SITE_URL}${it.path}`,
    })),
  };
}
