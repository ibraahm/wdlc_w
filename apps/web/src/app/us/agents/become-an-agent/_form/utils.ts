// Framework-free helpers for the agent application form: US phone, ZIP and
// country handling. The option lists live in @wdlc/shared/agent-application.

export const US_COUNTRY = 'United States';
export const US_PHONE_PATTERN = /^[2-9]\d{2}[2-9]\d{6}$/;
export const US_ZIP_PATTERN = /^\d{5}(?:-\d{4})?$/;

// Maps a Nominatim country name/code to the single intake country we support.
export function normalizeCountry(name?: string): string {
  if (!name) return '';
  const n = name.toLowerCase();
  if (n.includes('united states')) return US_COUNTRY;
  if (n === 'usa' || n === 'us') return US_COUNTRY;
  return '';
}

export const ESIGN_CONSENT_TEXT =
  'I certify that the information in this application is true and complete, and I agree that typing my name below is my electronic signature.';

export function getUsPhoneDigits(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('1')) return digits.slice(1);
  if (digits.length === 10) return digits;
  return '';
}

export function formatUsPhoneInput(value: string): string {
  const raw = value.replace(/\D/g, '');
  const digits = (raw.length > 10 && raw.startsWith('1') ? raw.slice(1) : raw).slice(0, 10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export function isValidUsPhone(value: string): boolean {
  return US_PHONE_PATTERN.test(getUsPhoneDigits(value));
}

export function toE164UsPhone(value: string): string {
  return `+1${getUsPhoneDigits(value)}`;
}

export function formatUsZip(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 9);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export function isValidUsZip(value: string): boolean {
  return US_ZIP_PATTERN.test(value.trim());
}
