// How a network country pays out, as the admin's network editor stores it and
// the public site reads it.
export const PAYOUT_TYPES = {
  cash: 'Cash Collection',
  mobile: 'Mobile Money',
  bank: 'Bank Transfer',
} as const;
