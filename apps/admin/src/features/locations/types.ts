export type AdminLocation = {
  id: string;
  businessName: string;
  addressLine: string | null;
  city: string;
  state: string;
  zip: string | null;
  country: string;
  publicPhone: string | null;
  latitude: number | null;
  longitude: number | null;
  active: boolean;
  importKey: string | null;
  createdAt: string;
};

export type LocationInput = {
  businessName: string;
  addressLine?: string;
  city: string;
  state: string;
  zip?: string;
  country?: string;
  publicPhone?: string;
  active?: boolean;
};
