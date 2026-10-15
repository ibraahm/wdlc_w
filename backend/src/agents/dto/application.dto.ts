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

// Admin correction of any applicant-provided field on the application (name,
// email, business details, operations, history, etc.). A PATCH: only the
// fields present are changed. Signature/consent evidence and system metadata
// are intentionally NOT editable here. Allowed even on locked records; audited.
export class UpdateApplicationDetailsDto {
  @IsOptional() @IsIn(['INDIVIDUAL', 'BUSINESS']) applicantType?: string;
  @IsOptional() @IsString() @MaxLength(120) firstName?: string;
  @IsOptional() @IsString() @MaxLength(120) lastName?: string;
  @IsOptional() @IsString() @MaxLength(200) company?: string;
  @IsOptional() @IsEmail() @MaxLength(200) email?: string;

  @IsOptional() @IsString() @MaxLength(300) businessStreet?: string;
  @IsOptional() @IsString() @IsIn(['United States']) businessCountry?: string;
  @IsOptional() @IsString() @IsIn(US_STATES) businessState?: string;
  @IsOptional() @IsString() @MaxLength(120) businessCity?: string;
  @IsOptional() @IsString() @MaxLength(10) @Matches(/^\d{5}(?:-\d{4})?$/, { message: 'businessZip must be a valid U.S. ZIP code' }) businessZip?: string;
  @IsOptional() @IsString() @MaxLength(12) @Matches(/^\+1[2-9]\d{2}[2-9]\d{6}$/, { message: 'businessPhone must be a valid U.S. phone number' }) businessPhone?: string;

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
  @IsOptional() @IsString() @MaxLength(60) anticipatedDollarVolume?: string;
  @IsOptional() @IsString() @MaxLength(60) totalLocations?: string;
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
