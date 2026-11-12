export type PayoutDetails = {
  mobileMoney?: string[];
  cashPartner?: string;
  bankName?: string;
  overview?: string;
};

export type NetworkCountry = {
  id: string;
  name: string;
  payoutTypes: string[];
  payoutDetails?: PayoutDetails;
  flagUrl?: string;
  active: boolean;
  updatedAt?: string;
};
