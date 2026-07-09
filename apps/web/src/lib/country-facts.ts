// Verifiable, non-fabricated reference facts per destination country, used to
// make each corridor page genuinely distinctive for SEO WITHOUT inventing any
// company facts, fees, exchange rates, or remittance statistics.
//
// Only two stable, world-knowledge facts are stored: the country's national
// currency (ISO 4217) and its world region. These are geographic facts, not
// claims about World Direct Link's service. Anything company-specific (fees,
// rates, payout currency) is deliberately absent. An admin can override or
// extend a country's copy via the network map's `overview` field.

export type CountryFacts = { currency: string; code: string; region: string };

// Keyed by the network-map country name (matched case-insensitively, with
// punctuation/whitespace normalized, so "Cote d'Ivoire" etc. resolve).
const FACTS: Record<string, CountryFacts> = {
  angola: { currency: 'Angolan Kwanza', code: 'AOA', region: 'Southern Africa' },
  australia: { currency: 'Australian Dollar', code: 'AUD', region: 'Oceania' },
  austria: { currency: 'Euro', code: 'EUR', region: 'Europe' },
  belgium: { currency: 'Euro', code: 'EUR', region: 'Europe' },
  benin: { currency: 'West African CFA Franc', code: 'XOF', region: 'West Africa' },
  canada: { currency: 'Canadian Dollar', code: 'CAD', region: 'North America' },
  chad: { currency: 'Central African CFA Franc', code: 'XAF', region: 'Central Africa' },
  china: { currency: 'Chinese Yuan (Renminbi)', code: 'CNY', region: 'East Asia' },
  'congo the democratic republic of the': { currency: 'Congolese Franc', code: 'CDF', region: 'Central Africa' },
  'cote d ivoire': { currency: 'West African CFA Franc', code: 'XOF', region: 'West Africa' },
  denmark: { currency: 'Danish Krone', code: 'DKK', region: 'Europe' },
  djibouti: { currency: 'Djiboutian Franc', code: 'DJF', region: 'the Horn of Africa' },
  egypt: { currency: 'Egyptian Pound', code: 'EGP', region: 'North Africa' },
  finland: { currency: 'Euro', code: 'EUR', region: 'Europe' },
  france: { currency: 'Euro', code: 'EUR', region: 'Europe' },
  germany: { currency: 'Euro', code: 'EUR', region: 'Europe' },
  ghana: { currency: 'Ghanaian Cedi', code: 'GHS', region: 'West Africa' },
  greece: { currency: 'Euro', code: 'EUR', region: 'Europe' },
  india: { currency: 'Indian Rupee', code: 'INR', region: 'South Asia' },
  indonesia: { currency: 'Indonesian Rupiah', code: 'IDR', region: 'Southeast Asia' },
  ireland: { currency: 'Euro', code: 'EUR', region: 'Europe' },
  italy: { currency: 'Euro', code: 'EUR', region: 'Europe' },
  kenya: { currency: 'Kenyan Shilling', code: 'KES', region: 'East Africa' },
  kuwait: { currency: 'Kuwaiti Dinar', code: 'KWD', region: 'the Middle East' },
  malaysia: { currency: 'Malaysian Ringgit', code: 'MYR', region: 'Southeast Asia' },
  malta: { currency: 'Euro', code: 'EUR', region: 'Europe' },
  mozambique: { currency: 'Mozambican Metical', code: 'MZN', region: 'Southern Africa' },
  netherlands: { currency: 'Euro', code: 'EUR', region: 'Europe' },
  nigeria: { currency: 'Nigerian Naira', code: 'NGN', region: 'West Africa' },
  norway: { currency: 'Norwegian Krone', code: 'NOK', region: 'Europe' },
  oman: { currency: 'Omani Rial', code: 'OMR', region: 'the Middle East' },
  'saudi arabia': { currency: 'Saudi Riyal', code: 'SAR', region: 'the Middle East' },
  senegal: { currency: 'West African CFA Franc', code: 'XOF', region: 'West Africa' },
  somalia: { currency: 'Somali Shilling', code: 'SOS', region: 'the Horn of Africa' },
  'south africa': { currency: 'South African Rand', code: 'ZAR', region: 'Southern Africa' },
  'south sudan': { currency: 'South Sudanese Pound', code: 'SSP', region: 'East Africa' },
  sudan: { currency: 'Sudanese Pound', code: 'SDG', region: 'Northeast Africa' },
  sweden: { currency: 'Swedish Krona', code: 'SEK', region: 'Europe' },
  switzerland: { currency: 'Swiss Franc', code: 'CHF', region: 'Europe' },
  tanzania: { currency: 'Tanzanian Shilling', code: 'TZS', region: 'East Africa' },
  thailand: { currency: 'Thai Baht', code: 'THB', region: 'Southeast Asia' },
  togo: { currency: 'West African CFA Franc', code: 'XOF', region: 'West Africa' },
  turkey: { currency: 'Turkish Lira', code: 'TRY', region: 'Western Asia' },
  uganda: { currency: 'Ugandan Shilling', code: 'UGX', region: 'East Africa' },
  'united arab emirates': { currency: 'UAE Dirham', code: 'AED', region: 'the Middle East' },
  'united kingdom': { currency: 'Pound Sterling', code: 'GBP', region: 'Europe' },
  yemen: { currency: 'Yemeni Rial', code: 'YER', region: 'the Middle East' },
  zambia: { currency: 'Zambian Kwacha', code: 'ZMW', region: 'Southern Africa' },
};

function normalizeKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// The origin country — never a valid destination corridor.
export const ORIGIN_COUNTRY_KEYS = new Set([
  'united states of america',
  'united states',
  'usa',
]);

export function isOriginCountry(name: string): boolean {
  return ORIGIN_COUNTRY_KEYS.has(normalizeKey(name));
}

/** Verifiable currency + region facts for a country, or null if not on file. */
export function countryFacts(name: string): CountryFacts | null {
  return FACTS[normalizeKey(name)] ?? null;
}
