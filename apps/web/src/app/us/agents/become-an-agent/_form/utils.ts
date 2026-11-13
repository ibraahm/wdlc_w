// Framework-free helpers for the agent application form: US phone, ZIP and
// country handling. The option lists live in @wdlc/shared/agent-application.

import { isUsPhone, isUsZip, usPhoneDigits } from '@wdlc/shared/validation';

export const US_COUNTRY = 'United States';

export const ESIGN_CONSENT_TEXT =
  'I certify that the information in this application is true and complete, and I agree that typing my name below is my electronic signature.';

/** The ten national digits of a complete number, or '' for anything else. */
function completeUsPhoneDigits(value: string): string {
  const digits = usPhoneDigits(value);
  return digits.length === 10 ? digits : '';
}

export function formatUsPhoneInput(value: string): string {
  const raw = value.replace(/\D/g, '');
  const digits = (raw.length > 10 && raw.startsWith('1') ? raw.slice(1) : raw).slice(0, 10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export function isValidUsPhone(value: string): boolean {
  return isUsPhone(completeUsPhoneDigits(value));
}

export function toE164UsPhone(value: string): string {
  return `+1${completeUsPhoneDigits(value)}`;
}

export function formatUsZip(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 9);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export function isValidUsZip(value: string): boolean {
  return isUsZip(value.trim());
}
