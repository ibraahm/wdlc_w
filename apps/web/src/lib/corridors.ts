import { getCmsNetworkCountries, type CmsNetworkCountry } from './cms';
import { SITE_URL } from './locations-seo';
import { countryFacts, displayCountryName, isOriginCountry } from './country-facts';

// ── Corridor SEO model ───────────────────────────────────────────────────────
// "Corridor" = USA → destination country. One indexable page per country,
// generated from the same network map the admin maintains, so the public
// pages never drift from the real payout coverage. No rates/fees are shown
// (the platform is non-transactional and correspondent-settled), so there is
// no remittance-disclosure exposure - the pages advertise coverage and payout
// methods, not quotes.

export type Corridor = CmsNetworkCountry & { slug: string };

// Every corridor URL names both ends: /send-money/usa-to-djibouti.
export const ORIGIN_SLUG = 'usa';
const SLUG_PREFIX = `${ORIGIN_SLUG}-to-`;

/** URL-safe slug for a country name, e.g. "Côte d'Ivoire" → "cote-divoire". */
export function countrySlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // strip accents
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Canonical payout types stored in the network map → customer-friendly display.
export const PAYOUT_LABELS: Record<string, string> = {
  'Cash Collection': 'Cash Pickup',
  'Cash Pickup': 'Cash Pickup',
  'Mobile Money': 'Mobile Wallet',
  'Mobile Wallet': 'Mobile Wallet',
  'Bank Transfer': 'Bank Deposit',
  'Bank Deposit': 'Bank Deposit',
};

export const PAYOUT_BLURB: Record<string, string> = {
  'Cash Pickup': 'Your recipient collects the funds in cash at an authorized payout location.',
  'Mobile Wallet': 'Funds are delivered straight to your recipient’s mobile money account.',
  'Bank Deposit': 'Funds are deposited directly into your recipient’s bank account.',
};

// What the recipient should have ready for each payout method. Kept general -
// the payout partner may ask for more, and the agent confirms the details.
export const RECIPIENT_NEEDS: Record<string, string[]> = {
  'Cash Pickup': [
    'A valid government-issued photo ID',
    'The transfer reference number you were given',
    'The sender’s full name and the expected amount',
  ],
  'Mobile Wallet': [
    'An active mobile money account in their own name',
    'The phone number linked to that account - give it to the agent exactly',
  ],
  'Bank Deposit': [
    'The account holder’s full name, exactly as the bank has it',
    'The bank name and account number (and branch, where the bank requires it)',
  ],
};

export function payoutLabel(type: string): string {
  return PAYOUT_LABELS[type] ?? type;
}

/** De-duplicated, friendly payout labels available for a country. */
export function payoutMethods(country: Pick<CmsNetworkCountry, 'payoutTypes'>): string[] {
  return Array.from(new Set((country.payoutTypes ?? []).map(payoutLabel)));
}

/** The admin-entered payout partner(s) behind one payout method, if any. */
export function payoutPartner(c: Pick<CmsNetworkCountry, 'payoutDetails'>, method: string): string | null {
  const d = c.payoutDetails ?? {};
  const value =
    method === 'Cash Pickup' ? d.cashPartner
    : method === 'Bank Deposit' ? d.bankName
    : method === 'Mobile Wallet' ? (d.mobileMoney ?? []).join(', ')
    : undefined;
  return value && value.trim() ? value.trim() : null;
}

/** Payout methods with their partner when known, e.g. "Cash Pickup (Dahabshiil)". */
export function payoutMethodsWithPartners(c: Corridor): string[] {
  return payoutMethods(c).map((m) => {
    const partner = payoutPartner(c, m);
    return partner ? `${m} (${partner})` : m;
  });
}

/**
 * Sibling corridors for internal linking: same region first, then the
 * countries that follow this one alphabetically (wrapping), so every
 * corridor gets inbound links instead of only the first few of the alphabet.
 */
export function relatedCorridors(c: Corridor, all: Corridor[], limit = 12): Corridor[] {
  const region = countryFacts(c.name)?.region;
  const idx = all.findIndex((x) => x.slug === c.slug);
  const rotated = [...all.slice(idx + 1), ...all.slice(0, Math.max(idx, 0))];
  const sameRegion = region ? rotated.filter((x) => countryFacts(x.name)?.region === region) : [];
  const rest = rotated.filter((x) => !sameRegion.includes(x));
  return [...sameRegion, ...rest].slice(0, limit);
}

/** All active corridors, alphabetized, each with a slug. */
export async function getCorridors(): Promise<Corridor[]> {
  const countries = await getCmsNetworkCountries();
  const bySlug = new Map<string, Corridor>();
  for (const c of countries) {
    if (c.active === false) continue;
    // The USA is the origin, not a destination - never a corridor.
    if (isOriginCountry(c.name)) continue;
    const country = countrySlug(c.name);
    // The network map is admin-editable, so two country names could slugify
    // to the same string (e.g. "Congo" and "Congo."). Keep the first so a
    // collision can never emit a duplicate static param or shadow a route.
    const slug = `${SLUG_PREFIX}${country}`;
    // The slug comes from the name as stored (so existing URLs never change);
    // pages show the everyday name ("DR Congo", not "Congo, the Democratic…").
    if (country && !bySlug.has(slug)) bySlug.set(slug, { ...c, name: displayCountryName(c.name), slug });
  }
  return Array.from(bySlug.values()).sort((a, b) => a.name.localeCompare(b.name));
}

/** Admin-authored free-text overview for a corridor, if set on the network map. */
export function corridorOverview(c: Corridor): string | null {
  const raw = c.payoutDetails?.overview;
  return raw && raw.trim() ? raw.trim() : null;
}

/** Shape corridors for the client widget, enriched with flag + currency facts. */
export function toWidgetCountries(corridors: Corridor[]) {
  return corridors.map((c) => {
    const f = countryFacts(c.name);
    // Payout is USD unless the network map sets a per-corridor override.
    const payoutCurrency = c.payoutDetails?.payoutCurrency;
    return {
      name: c.name,
      slug: c.slug,
      payoutTypes: c.payoutTypes,
      iso2: f?.iso2,
      currency: f?.currency,
      currencyCode: f?.code,
      payoutCurrency: payoutCurrency && payoutCurrency.trim() ? payoutCurrency.trim() : 'USD',
    };
  });
}

// Re-export so pages import corridor helpers + facts from one place.
export { countryFacts } from './country-facts';

export async function getCorridor(slug: string): Promise<Corridor | null> {
  const corridors = await getCorridors();
  return corridors.find((c) => c.slug === slug) ?? null;
}

/** JSON-LD Service describing the USA → country money-transfer corridor. */
export function corridorJsonLd(c: Corridor) {
  const methods = payoutMethods(c);
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    serviceType: 'Money transfer',
    name: `Send money from the USA to ${c.name}`,
    provider: {
      '@type': 'FinancialService',
      name: 'World Direct Link, Corp.',
      url: SITE_URL,
    },
    areaServed: [
      { '@type': 'Country', name: 'United States' },
      { '@type': 'Country', name: c.name },
    ],
    availableChannel: {
      '@type': 'ServiceChannel',
      serviceUrl: `${SITE_URL}/us/send-money/${c.slug}`,
    },
    description: `Send money from the United States to ${c.name} with World Direct Link, a licensed U.S. money transmitter. Payout by ${payoutMethodsWithPartners(c).join(', ')}.`,
  };
}

/** JSON-LD FAQPage for the common corridor questions (rich-result eligible). */
export function corridorFaqJsonLd(c: Corridor, faqs: { q: string; a: string }[]) {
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

// `requirements` adds the what-to-bring FAQs (switchable in admin).
export function corridorFaqs(c: Corridor, requirements = true): { q: string; a: string }[] {
  const methods = payoutMethodsWithPartners(c);
  const facts = countryFacts(c.name);
  return [
    {
      q: `How can I send money from the USA to ${c.name}?`,
      a: `Visit an authorized World Direct Link agent location in the United States to send money to ${c.name}. World Direct Link is a licensed U.S. money transmitter (NMLS ID 1119263) serving families since 1999.`,
    },
    {
      q: `How is money received in ${c.name}?`,
      a: `Recipients in ${c.name} can receive funds by ${methods.join(', ')}, depending on the payout partner in that market.`,
    },
    ...(requirements ? [{
      q: `What do I need to send money to ${c.name}?`,
      a: `Bring a valid government-issued photo ID, your recipient's full name as it appears on their ID, and their phone number or bank details depending on how they will be paid. Your agent will confirm anything else that is needed.`,
    },
    {
      q: `What does my recipient in ${c.name} need to collect the money?`,
      a: `For cash pickup, a valid photo ID and the transfer reference number. For mobile wallet payout, an active mobile money account in their name. For bank deposit, the account details must match the account holder's name. The payout partner may ask for more in some cases.`,
    }] : []),
    ...(facts
      ? [{
          q: `What currency is used in ${c.name}?`,
          a: `The national currency of ${c.name} is the ${facts.currency} (${facts.code}). ${c.name} is located in ${facts.region}.`,
        }]
      : []),
    {
      q: `Is World Direct Link licensed to send money to ${c.name}?`,
      a: `Yes. World Direct Link, Corp. is a FinCEN-registered Money Services Business and state-licensed money transmitter (NMLS ID 1119263). See our licenses page for state-by-state details.`,
    },
    {
      q: `Can I become a World Direct Link agent for the ${c.name} corridor?`,
      a: `Yes. Businesses can apply to become an authorized World Direct Link agent and offer money transfers to ${c.name} and our other destinations to their customers.`,
    },
  ];
}
