// The payout network as the admin maintains it: the countries we pay out to
// and how. No runtime imports, so client components can use it too.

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

// Canonical payout types stored in the network map → customer-friendly display.
export const PAYOUT_LABELS: Record<string, string> = {
  'Cash Collection': 'Cash Pickup',
  'Cash Pickup': 'Cash Pickup',
  'Mobile Money': 'Mobile Wallet',
  'Mobile Wallet': 'Mobile Wallet',
  'Bank Transfer': 'Bank Deposit',
  'Bank Deposit': 'Bank Deposit',
};

/** De-duplicated, customer-friendly payout labels available for a country. */
export function payoutMethods(country: Pick<NetworkCountry, 'payoutTypes'>): string[] {
  return Array.from(new Set((country.payoutTypes ?? []).map((t) => PAYOUT_LABELS[t] ?? t)));
}
