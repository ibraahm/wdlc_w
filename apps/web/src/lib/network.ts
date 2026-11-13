// The payout network as the admin maintains it: the countries we pay out to
// and how. No runtime imports, so client components can use it too.

import { PAYOUT_TYPES } from '@wdlc/shared/network/payout-types';

/** A country on the network map. */
export type NetworkCountry = {
  id: string;
  name: string;
  payoutTypes: string[];
  payoutDetails?: {
    mobileMoney?: string[];
    cashPartner?: string;
    bankName?: string;
    overview?: string;
    payoutCurrency?: string;
  };
  flagUrl?: string;
  active: boolean;
  updatedAt?: string;
};

// Stored payout types → customer-friendly display. Rows saved before the
// types were fixed may already hold the display wording.
const PAYOUT_LABELS: Record<string, string> = {
  [PAYOUT_TYPES.cash]: 'Cash Pickup',
  'Cash Pickup': 'Cash Pickup',
  [PAYOUT_TYPES.mobile]: 'Mobile Wallet',
  'Mobile Wallet': 'Mobile Wallet',
  [PAYOUT_TYPES.bank]: 'Bank Deposit',
  'Bank Deposit': 'Bank Deposit',
};

/** De-duplicated, customer-friendly payout labels available for a country. */
export function payoutMethods(country: Pick<NetworkCountry, 'payoutTypes'>): string[] {
  return Array.from(new Set((country.payoutTypes ?? []).map((t) => PAYOUT_LABELS[t] ?? t)));
}
