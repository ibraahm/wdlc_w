import { IsString, IsOptional, IsBoolean, IsEmail, MaxLength, IsIn, Matches, IsDateString } from 'class-validator';

const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
  'Delaware', 'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois',
  'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts',
  'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada',
  'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota',
  'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Puerto Rico', 'Rhode Island', 'South Carolina',
  'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington',
  'West Virginia', 'Wisconsin', 'Wyoming',
] as const;

export class CreateApplicationDto {
  @IsOptional() @IsIn(['INDIVIDUAL', 'BUSINESS']) applicantType?: string;
  @IsString() @MaxLength(120) firstName: string;
  @IsString() @MaxLength(120) lastName: string;
  @IsOptional() @IsString() @MaxLength(200) company?: string;
  @IsString() @MaxLength(300) businessStreet: string;
  @IsString() @IsIn(['United States']) businessCountry: string;
  @IsString() @IsIn(US_STATES) businessState: string;
  @IsString() @MaxLength(120) businessCity: string;
  @IsString() @MaxLength(10) @Matches(/^\d{5}(?:-\d{4})?$/, { message: 'businessZip must be a valid U.S. ZIP code' }) businessZip: string;
  @IsString() @MaxLength(12) @Matches(/^\+1[2-9]\d{2}[2-9]\d{6}$/, { message: 'businessPhone must be a valid U.S. phone number' }) businessPhone: string;
  @IsEmail() @MaxLength(200) email: string;

  @IsOptional() @IsString() @MaxLength(120) howFound?: string;
  @IsOptional() @IsString() @MaxLength(200) howFoundOther?: string;
  @IsOptional() @IsString() @MaxLength(120) businessType?: string;
  @IsOptional() @IsString() @MaxLength(200) businessTypeOther?: string;
  @IsOptional() @IsString() @MaxLength(120) productsOffered?: string;

  @IsOptional() @IsBoolean() currentlyProvides?: boolean;
  @IsOptional() @IsString() @MaxLength(120) currentProvider?: string;
  @IsOptional() @IsString() @MaxLength(200) currentProviderOther?: string;
  @IsOptional() @IsBoolean() providedPast?: boolean;
  @IsOptional() @IsString() @MaxLength(120) pastProvider?: string;
  @IsOptional() @IsString() @MaxLength(200) pastProviderOther?: string;
  @IsOptional() @IsBoolean() declinedBefore?: boolean;
  @IsOptional() @IsString() @MaxLength(1000) declinedExplain?: string;

  @IsOptional() @IsString() @MaxLength(120) preferredLanguage?: string;
  @IsOptional() @IsString() @MaxLength(120) preferredLanguageOther?: string;
  @IsOptional() @IsString() @MaxLength(120) monthlyVolume?: string;
  @IsOptional() @IsString() @MaxLength(60) totalLocations?: string;
  @IsOptional() @IsString() @MaxLength(2000) comments?: string;

  @IsString() @MaxLength(200) signatureName: string;
  @IsOptional() @IsString() @MaxLength(120) signatureTitle?: string;
  @IsBoolean() signatureConsent: boolean;
  @IsString() @MaxLength(1000) signatureConsentText: string;
  @IsOptional() @IsDateString() signatureClientTimestamp?: string;
  // The signer's browser user-agent, captured client-side so the record is the
  // real browser rather than the server-to-server hop.
  @IsOptional() @IsString() @MaxLength(500) signatureUserAgent?: string;

  @IsOptional() @IsString() @MaxLength(60) anticipatedDollarVolume?: string;
  @IsOptional() @IsString() @MaxLength(1000) humanVerificationToken?: string;
  @IsOptional() @IsString() @MaxLength(20) humanVerificationAnswer?: string;
}

export class UpdateApplicationStatusDto {
  @IsString() @IsIn(['NEW', 'REVIEWING', 'APPROVED', 'REJECTED']) status: string;
}

// Admin correction of the business/service address (e.g. an applicant entered a
// home address). Allowed even on locked records; always audited.
export class UpdateApplicationAddressDto {
  @IsString() @MaxLength(300) businessStreet: string;
  @IsString() @IsIn(['United States']) businessCountry: string;
  @IsString() @IsIn(US_STATES) businessState: string;
  @IsString() @MaxLength(120) businessCity: string;
  @IsString() @MaxLength(10) @Matches(/^\d{5}(?:-\d{4})?$/, { message: 'businessZip must be a valid U.S. ZIP code' }) businessZip: string;
  @IsString() @MaxLength(12) @Matches(/^\+1[2-9]\d{2}[2-9]\d{6}$/, { message: 'businessPhone must be a valid U.S. phone number' }) businessPhone: string;
}

const BUSINESS_TYPES = [
  'Check Casher', 'Convenience Store', 'Ethnic Grocery', 'Grocery', 'Liquor Store',
  'Multi Service', 'Pharmacy', 'Port', 'Other', 'Biller (Receiving Payments)',
];

// Admin correction of the applicant's identity/business fields. The signature
// block, consent text, and submission metadata are deliberately NOT editable -
// they are the attested record. Every edit is audited with before/after.
// Choice lists mirrored from the public form (agent-application-utils.ts), so
// admin corrections stay within the answers applicants could give.
export const HOW_FOUND_OPTIONS = [
  'Advertisement in newspaper / publication', 'Social media (eg Facebook)', 'Word of mouth',
  'World Direct Link sales representative', 'World Direct Link website', 'Other',
];
export const PRODUCT_OPTIONS = ['Money Transmission'];
export const LANGUAGE_OPTIONS = ['English', 'Spanish', 'French', 'Arabic', 'Somali', 'Amharic', 'Other'];

export class UpdateApplicantDto {
  @IsOptional() @IsIn(['INDIVIDUAL', 'BUSINESS']) applicantType?: string;
  @IsOptional() @IsString() @MaxLength(120) firstName?: string;
  @IsOptional() @IsString() @MaxLength(120) lastName?: string;
  @IsOptional() @IsString() @MaxLength(200) company?: string;
  @IsOptional() @IsEmail() @MaxLength(200) email?: string;
  @IsOptional() @IsString() @Matches(/^\+1[2-9]\d{2}[2-9]\d{6}$/, { message: 'businessPhone must be a valid U.S. phone number' }) businessPhone?: string;
  @IsOptional() @IsIn(BUSINESS_TYPES) businessType?: string;
  @IsOptional() @IsString() @MaxLength(200) businessTypeOther?: string;

  @IsOptional() @IsIn(HOW_FOUND_OPTIONS) howFound?: string;
  @IsOptional() @IsString() @MaxLength(200) howFoundOther?: string;
  @IsOptional() @IsIn(PRODUCT_OPTIONS) productsOffered?: string;
  @IsOptional() @IsIn(LANGUAGE_OPTIONS) preferredLanguage?: string;
  @IsOptional() @IsString() @MaxLength(120) preferredLanguageOther?: string;
  @IsOptional() @IsString() @MaxLength(120) monthlyVolume?: string;

  // Money-transfer history: each yes/no carries a follow-up that only applies on "yes".
  @IsOptional() @IsBoolean() currentlyProvides?: boolean;
  @IsOptional() @IsString() @MaxLength(120) currentProvider?: string;
  @IsOptional() @IsBoolean() providedPast?: boolean;
  @IsOptional() @IsString() @MaxLength(120) pastProvider?: string;
  @IsOptional() @IsBoolean() declinedBefore?: boolean;
  @IsOptional() @IsString() @MaxLength(1000) declinedExplain?: string;
}

// Selection lists mirrored from the public form (agent-application-utils.ts).
// Admin edits are constrained to the same choices applicants get.
export const DOLLAR_VOLUME_OPTIONS = [
  '$0 - $50,000', '$50,000 - $100,000', '$100,000 - $250,000',
  '$250,000 - $500,000', '$500,000 - $1,000,000', 'Over $1,000,000',
];
export const LOCATION_COUNT_OPTIONS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10+'];

// Admin correction of volume/locations - legacy applications predate these
// selections (free text or absent), so admins can set them during review.
export class UpdateApplicationDetailsDto {
  @IsOptional() @IsIn(DOLLAR_VOLUME_OPTIONS) anticipatedDollarVolume?: string;
  @IsOptional() @IsIn(LOCATION_COUNT_OPTIONS) totalLocations?: string;
  @IsOptional() @IsString() @MaxLength(2000) comments?: string;
}

// Multipart fields accompanying the uploaded PDF when sending a document for
// e-signature. The file itself is handled by the upload interceptor. Numeric
// placement values arrive as strings and are parsed in the service.
export class SendDocuSignDto {
  @IsOptional() @IsString() @MaxLength(200) emailSubject?: string;
  @IsOptional() @IsString() @MaxLength(200) signerName?: string;
  @IsOptional() @IsString() @MaxLength(200) signerEmail?: string;
  // Comma-separated CC email addresses.
  @IsOptional() @IsString() @MaxLength(1000) cc?: string;
  @IsOptional() @IsString() @MaxLength(120) anchorString?: string;
  @IsOptional() @IsString() @MaxLength(10) anchorXOffset?: string;
  @IsOptional() @IsString() @MaxLength(10) anchorYOffset?: string;
  @IsOptional() @IsString() @MaxLength(4) page?: string;
  @IsOptional() @IsString() @MaxLength(6) x?: string;
  @IsOptional() @IsString() @MaxLength(6) y?: string;
}
