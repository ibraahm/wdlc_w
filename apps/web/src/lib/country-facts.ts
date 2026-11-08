// Verifiable, non-fabricated reference facts per destination country, used to
// make each corridor page genuinely distinctive for SEO and to render the
// transfer widget - WITHOUT inventing any company facts, fees, exchange rates,
// or remittance statistics.
//
// Three stable, world-knowledge facts are stored: the country's national
// currency (ISO 4217), its ISO 3166-1 alpha-2 code (for flags), and its world
// region. These are geographic facts, not claims about World Direct Link's
// service. Anything company-specific (fees, rates, payout currency) is absent.

export type CountryFacts = { currency: string; code: string; iso2: string; region: string };

// Keyed by the network-map country name (matched case-insensitively, with
// punctuation/whitespace normalized, so "Cote d'Ivoire" etc. resolve).
const FACTS: Record<string, CountryFacts> = {
  angola: { currency: 'Angolan Kwanza', code: 'AOA', iso2: 'AO', region: 'Southern Africa' },
  australia: { currency: 'Australian Dollar', code: 'AUD', iso2: 'AU', region: 'Oceania' },
  austria: { currency: 'Euro', code: 'EUR', iso2: 'AT', region: 'Europe' },
  belgium: { currency: 'Euro', code: 'EUR', iso2: 'BE', region: 'Europe' },
  benin: { currency: 'West African CFA Franc', code: 'XOF', iso2: 'BJ', region: 'West Africa' },
  burundi: { currency: 'Burundian Franc', code: 'BIF', iso2: 'BI', region: 'East Africa' },
  canada: { currency: 'Canadian Dollar', code: 'CAD', iso2: 'CA', region: 'North America' },
  chad: { currency: 'Central African CFA Franc', code: 'XAF', iso2: 'TD', region: 'Central Africa' },
  china: { currency: 'Chinese Yuan (Renminbi)', code: 'CNY', iso2: 'CN', region: 'East Asia' },
  'congo the democratic republic of the': { currency: 'Congolese Franc', code: 'CDF', iso2: 'CD', region: 'Central Africa' },
  'cote d ivoire': { currency: 'West African CFA Franc', code: 'XOF', iso2: 'CI', region: 'West Africa' },
  denmark: { currency: 'Danish Krone', code: 'DKK', iso2: 'DK', region: 'Europe' },
  djibouti: { currency: 'Djiboutian Franc', code: 'DJF', iso2: 'DJ', region: 'the Horn of Africa' },
  egypt: { currency: 'Egyptian Pound', code: 'EGP', iso2: 'EG', region: 'North Africa' },
  ethiopia: { currency: 'Ethiopian Birr', code: 'ETB', iso2: 'ET', region: 'the Horn of Africa' },
  eritrea: { currency: 'Eritrean Nakfa', code: 'ERN', iso2: 'ER', region: 'the Horn of Africa' },
  finland: { currency: 'Euro', code: 'EUR', iso2: 'FI', region: 'Europe' },
  france: { currency: 'Euro', code: 'EUR', iso2: 'FR', region: 'Europe' },
  germany: { currency: 'Euro', code: 'EUR', iso2: 'DE', region: 'Europe' },
  ghana: { currency: 'Ghanaian Cedi', code: 'GHS', iso2: 'GH', region: 'West Africa' },
  greece: { currency: 'Euro', code: 'EUR', iso2: 'GR', region: 'Europe' },
  india: { currency: 'Indian Rupee', code: 'INR', iso2: 'IN', region: 'South Asia' },
  indonesia: { currency: 'Indonesian Rupiah', code: 'IDR', iso2: 'ID', region: 'Southeast Asia' },
  ireland: { currency: 'Euro', code: 'EUR', iso2: 'IE', region: 'Europe' },
  italy: { currency: 'Euro', code: 'EUR', iso2: 'IT', region: 'Europe' },
  kenya: { currency: 'Kenyan Shilling', code: 'KES', iso2: 'KE', region: 'East Africa' },
  kuwait: { currency: 'Kuwaiti Dinar', code: 'KWD', iso2: 'KW', region: 'the Middle East' },
  malaysia: { currency: 'Malaysian Ringgit', code: 'MYR', iso2: 'MY', region: 'Southeast Asia' },
  malta: { currency: 'Euro', code: 'EUR', iso2: 'MT', region: 'Europe' },
  mozambique: { currency: 'Mozambican Metical', code: 'MZN', iso2: 'MZ', region: 'Southern Africa' },
  netherlands: { currency: 'Euro', code: 'EUR', iso2: 'NL', region: 'Europe' },
  nigeria: { currency: 'Nigerian Naira', code: 'NGN', iso2: 'NG', region: 'West Africa' },
  norway: { currency: 'Norwegian Krone', code: 'NOK', iso2: 'NO', region: 'Europe' },
  oman: { currency: 'Omani Rial', code: 'OMR', iso2: 'OM', region: 'the Middle East' },
  'saudi arabia': { currency: 'Saudi Riyal', code: 'SAR', iso2: 'SA', region: 'the Middle East' },
  rwanda: { currency: 'Rwandan Franc', code: 'RWF', iso2: 'RW', region: 'East Africa' },
  senegal: { currency: 'West African CFA Franc', code: 'XOF', iso2: 'SN', region: 'West Africa' },
  somalia: { currency: 'Somali Shilling', code: 'SOS', iso2: 'SO', region: 'the Horn of Africa' },
  'south africa': { currency: 'South African Rand', code: 'ZAR', iso2: 'ZA', region: 'Southern Africa' },
  'south sudan': { currency: 'South Sudanese Pound', code: 'SSP', iso2: 'SS', region: 'East Africa' },
  sudan: { currency: 'Sudanese Pound', code: 'SDG', iso2: 'SD', region: 'Northeast Africa' },
  sweden: { currency: 'Swedish Krona', code: 'SEK', iso2: 'SE', region: 'Europe' },
  switzerland: { currency: 'Swiss Franc', code: 'CHF', iso2: 'CH', region: 'Europe' },
  tanzania: { currency: 'Tanzanian Shilling', code: 'TZS', iso2: 'TZ', region: 'East Africa' },
  thailand: { currency: 'Thai Baht', code: 'THB', iso2: 'TH', region: 'Southeast Asia' },
  togo: { currency: 'West African CFA Franc', code: 'XOF', iso2: 'TG', region: 'West Africa' },
  turkey: { currency: 'Turkish Lira', code: 'TRY', iso2: 'TR', region: 'Western Asia' },
  uganda: { currency: 'Ugandan Shilling', code: 'UGX', iso2: 'UG', region: 'East Africa' },
  'united arab emirates': { currency: 'UAE Dirham', code: 'AED', iso2: 'AE', region: 'the Middle East' },
  'united kingdom': { currency: 'Pound Sterling', code: 'GBP', iso2: 'GB', region: 'Europe' },
  yemen: { currency: 'Yemeni Rial', code: 'YER', iso2: 'YE', region: 'the Middle East' },
  zambia: { currency: 'Zambian Kwacha', code: 'ZMW', iso2: 'ZM', region: 'Southern Africa' },
};

function normalizeKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// The origin country - never a valid destination corridor.
export const ORIGIN_COUNTRY_KEYS = new Set([
  'united states of america',
  'united states',
  'usa',
]);

export function isOriginCountry(name: string): boolean {
  return ORIGIN_COUNTRY_KEYS.has(normalizeKey(name));
}

/** Verifiable currency + ISO + region facts for a country, or null if unknown. */
// ISO-3166-style list names ("Congo, the Democratic Republic of the") read
// awkwardly on a page, so they are shown by their everyday name instead.
// Keyed by normalizeKey of the source name.
const DISPLAY_NAMES: Record<string, string> = {
  'congo the democratic republic of the': 'DR Congo',
  'tanzania united republic of': 'Tanzania',
  'iran islamic republic of': 'Iran',
  'korea republic of': 'South Korea',
  'syrian arab republic': 'Syria',
  'viet nam': 'Vietnam',
  'lao people s democratic republic': 'Laos',
  'bolivia plurinational state of': 'Bolivia',
  'venezuela bolivarian republic of': 'Venezuela',
  'moldova republic of': 'Moldova',
  'russian federation': 'Russia',
  'palestine state of': 'Palestine',
};
const SOURCE_KEY_BY_DISPLAY = new Map(Object.entries(DISPLAY_NAMES).map(([src, shown]) => [normalizeKey(shown), src]));

/** Everyday name for a country as it appears in the admin network list. */
export function displayCountryName(name: string): string {
  const mapped = DISPLAY_NAMES[normalizeKey(name)];
  if (mapped) return mapped;
  // Any other "Name, qualifier" form: show the name part only.
  return name.includes(',') ? name.split(',')[0]!.trim() : name;
}

export function countryFacts(name: string): CountryFacts | null {
  const key = normalizeKey(name);
  return FACTS[key] ?? FACTS[SOURCE_KEY_BY_DISPLAY.get(key) ?? ''] ?? null;
}
