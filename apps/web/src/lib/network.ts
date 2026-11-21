// The payout network: the countries we pay out to and how. No runtime imports,
// so client components can use it too. The countries are in network-countries.ts.

export const PAYOUT_TYPES = {
  cash: 'Cash Collection',
  mobile: 'Mobile Money',
  bank: 'Bank Transfer',
} as const;

type PayoutType = (typeof PAYOUT_TYPES)[keyof typeof PAYOUT_TYPES];

export type NetworkCountry = {
  name: string;
  payoutTypes: PayoutType[];
  /** Optional specifics shown on the country's page. */
  payoutDetails?: {
    mobileMoney?: string[];
    cashPartner?: string;
    bankName?: string;
    overview?: string;
    /** Defaults to USD. */
    payoutCurrency?: string;
  };
};

const PAYOUT_LABELS: Record<PayoutType, string> = {
  [PAYOUT_TYPES.cash]: 'Cash Pickup',
  [PAYOUT_TYPES.mobile]: 'Mobile Wallet',
  [PAYOUT_TYPES.bank]: 'Bank Deposit',
};

/** Customer-friendly payout labels available for a country. */
export function payoutMethods(country: Pick<NetworkCountry, 'payoutTypes'>): string[] {
  return country.payoutTypes.map((t) => PAYOUT_LABELS[t]);
}
