import { SITE_URL } from './routes';
import { company, NMLS_RECORD_URL } from './company';

// Site-wide structured data built ONLY from real company facts in site.ts -
// no invented data. The Organization/WebSite nodes give search engines a single
// authoritative entity for the brand (Knowledge Panel, sitelinks), and
// BreadcrumbList powers breadcrumb rich results.

const ORG_ID = `${SITE_URL}/#organization`;

// Phone in E.164 for schema (tel:+1XXXXXXXXXX).
function e164(number: string): string {
  const digits = number.replace(/\D/g, '');
  return digits.length === 10 ? `+1${digits}` : `+${digits}`;
}

/**
 * The company's head-office address. The two call sites have always written
 * the country differently ("US" on the Organization node, "USA" on the agent
 * network node); each keeps its own until one form is chosen.
 */
export function companyPostalAddress(addressCountry: 'US' | 'USA') {
  return {
    '@type': 'PostalAddress',
    streetAddress: company.address.line1,
    addressLocality: company.address.city,
    addressRegion: company.address.state,
    postalCode: company.address.zip,
    addressCountry,
  };
}

/** Authoritative Organization node for World Direct Link (money transmitter).
 *  `profiles` are the official social profile URLs (see lib/social.ts). */
export function organizationJsonLd(profiles: string[] = []) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FinancialService',
    '@id': ORG_ID,
    name: company.legalName,
    alternateName: company.shortName,
    url: SITE_URL,
    logo: `${SITE_URL}/opengraph-image`,
    image: `${SITE_URL}/opengraph-image`,
    slogan: company.tagline,
    email: company.email,
    telephone: e164(company.tollFree),
    foundingDate: company.founded,
    address: companyPostalAddress('US'),
    areaServed: { '@type': 'Country', name: 'United States' },
    identifier: { '@type': 'PropertyValue', propertyID: 'NMLS', value: company.nmls },
    sameAs: [NMLS_RECORD_URL, ...profiles],
  };
}

/** WebSite node linked to the organization (helps entity consolidation). */
export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: SITE_URL,
    name: company.legalName,
    publisher: { '@id': ORG_ID },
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

/** BreadcrumbList from an ordered list of crumbs (last item has no url). */
export function breadcrumbJsonLd(items: { name: string; path?: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      ...(it.path ? { item: `${SITE_URL}${it.path}` } : {}),
    })),
  };
}
