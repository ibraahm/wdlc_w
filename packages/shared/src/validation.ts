// Input rules both apps check before calling the backend (which checks again).

/** Branch codes are six lowercase letters or digits, e.g. "uswdlc". */
export const isBranchCode = (value: string) => /^[a-z0-9]{6}$/.test(value);

/**
 * The digits of a U.S. number without punctuation or the +1 country code. Ten
 * digits for a complete number; an incomplete or over-long one keeps whatever
 * digits it has.
 */
export function usPhoneDigits(input: string | null | undefined): string {
  return (input ?? '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
}

/** NANP: ten digits, area code and exchange each starting with 2-9. */
export const isUsPhone = (digits: string) => /^[2-9]\d{2}[2-9]\d{6}$/.test(digits);

/** Five-digit ZIP, optionally ZIP+4. */
export const isUsZip = (value: string) => /^\d{5}(?:-\d{4})?$/.test(value);
