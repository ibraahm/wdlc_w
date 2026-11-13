export type AgentApplication = {
  id: string;
  applicantType?: string;
  firstName: string;
  lastName: string;
  company: string | null;
  businessStreet: string;
  businessCountry: string;
  businessState: string | null;
  businessCity: string;
  businessZip: string;
  businessPhone: string;
  email: string;
  howFound: string | null;
  howFoundOther: string | null;
  businessType: string | null;
  businessTypeOther: string | null;
  productsOffered: string | null;
  currentlyProvides: boolean;
  currentProvider: string | null;
  currentProviderOther: string | null;
  providedPast: boolean;
  pastProvider: string | null;
  pastProviderOther: string | null;
  declinedBefore: boolean;
  declinedExplain: string | null;
  preferredLanguage: string | null;
  preferredLanguageOther: string | null;
  monthlyVolume: string | null;
  anticipatedDollarVolume: string | null;
  totalLocations: string | null;
  comments: string | null;
  signatureName: string | null;
  signatureTitle: string | null;
  signatureConsent: boolean;
  signatureConsentText: string | null;
  signatureClientTimestamp: string | null;
  signatureAcceptedAt: string | null;
  signatureIp: string | null;
  signatureUserAgent: string | null;
  status: string;
  createdAt: string;
  archivedAt?: string | null;
  ddFile?: {
    id: string;
    stage: string;
    riskRating: 'LOW' | 'MEDIUM' | 'HIGH' | null;
    updatedAt: string;
    archivedAt?: string | null;
  } | null;
};

export type ApplicationAddress = {
  businessStreet: string;
  businessCountry: string;
  businessState: string;
  businessCity: string;
  businessZip: string;
  businessPhone: string;
};

export type ApplicantFields = {
  applicantType?: string;
  firstName?: string; lastName?: string; company?: string;
  email?: string; businessPhone?: string; businessType?: string; businessTypeOther?: string;
  howFound?: string; howFoundOther?: string; productsOffered?: string;
  preferredLanguage?: string; preferredLanguageOther?: string; monthlyVolume?: string;
  currentlyProvides?: boolean; currentProvider?: string;
  providedPast?: boolean; pastProvider?: string;
  declinedBefore?: boolean; declinedExplain?: string;
};

export type TellerApplication = {
  id: string;
  branchCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  addressLine?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  signatureName?: string | null;
  status: string;
  createdAt: string;
};
