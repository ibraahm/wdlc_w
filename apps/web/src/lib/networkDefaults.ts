import { PAYOUT_TYPES } from '@wdlc/shared/network/payout-types';
import type { NetworkCountry } from './network';

const { cash: CASH, mobile: MOBILE, bank: BANK } = PAYOUT_TYPES;

const countryRows = [
  { name: 'Angola', payoutTypes: [CASH] },
  { name: 'Australia', payoutTypes: [CASH] },
  { name: 'Austria', payoutTypes: [CASH] },
  { name: 'Belgium', payoutTypes: [CASH] },
  { name: 'Benin', payoutTypes: [CASH] },
  { name: 'Canada', payoutTypes: [CASH] },
  { name: 'Chad', payoutTypes: [CASH] },
  { name: 'China', payoutTypes: [CASH] },
  { name: 'Congo, the Democratic Republic of the', payoutTypes: [CASH] },
  { name: "Cote d'Ivoire", payoutTypes: [CASH] },
  { name: 'Denmark', payoutTypes: [CASH] },
  { name: 'Djibouti', payoutTypes: [CASH] },
  { name: 'Egypt', payoutTypes: [CASH] },
  { name: 'Finland', payoutTypes: [CASH] },
  { name: 'France', payoutTypes: [CASH] },
  { name: 'Germany', payoutTypes: [CASH] },
  { name: 'Ghana', payoutTypes: [CASH] },
  { name: 'Greece', payoutTypes: [CASH] },
  { name: 'India', payoutTypes: [CASH] },
  { name: 'Indonesia', payoutTypes: [CASH] },
  { name: 'Ireland', payoutTypes: [CASH] },
  { name: 'Italy', payoutTypes: [CASH] },
  { name: 'Kenya', payoutTypes: [CASH, MOBILE] },
  { name: 'Kuwait', payoutTypes: [CASH] },
  { name: 'Malaysia', payoutTypes: [CASH] },
  { name: 'Malta', payoutTypes: [CASH] },
  { name: 'Mozambique', payoutTypes: [CASH] },
  { name: 'Netherlands', payoutTypes: [CASH] },
  { name: 'Nigeria', payoutTypes: [CASH] },
  { name: 'Norway', payoutTypes: [CASH] },
  { name: 'Oman', payoutTypes: [CASH] },
  { name: 'Saudi Arabia', payoutTypes: [CASH] },
  { name: 'Senegal', payoutTypes: [CASH] },
  { name: 'Somalia', payoutTypes: [BANK, CASH, MOBILE] },
  { name: 'South Africa', payoutTypes: [CASH] },
  { name: 'South Sudan', payoutTypes: [CASH] },
  { name: 'Sudan', payoutTypes: [CASH] },
  { name: 'Sweden', payoutTypes: [CASH] },
  { name: 'Switzerland', payoutTypes: [CASH] },
  { name: 'Tanzania', payoutTypes: [CASH] },
  { name: 'Thailand', payoutTypes: [CASH] },
  { name: 'Togo', payoutTypes: [CASH] },
  { name: 'Turkey', payoutTypes: [BANK, CASH] },
  { name: 'Uganda', payoutTypes: [CASH, MOBILE] },
  { name: 'United Arab Emirates', payoutTypes: [CASH] },
  { name: 'United Kingdom', payoutTypes: [CASH] },
  { name: 'United States of America', payoutTypes: [CASH] },
  { name: 'Yemen', payoutTypes: [CASH] },
  { name: 'Zambia', payoutTypes: [CASH] },
];

function countryId(name: string) {
  return `seed-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}`;
}

export const defaultNetworkCountries: NetworkCountry[] = countryRows.map((country) => ({
  id: countryId(country.name),
  name: country.name,
  payoutTypes: country.payoutTypes,
  payoutDetails: {},
  active: true,
}));
