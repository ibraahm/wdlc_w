// Input rules the console checks before calling the backend (which checks again).

/** Branch codes are six lowercase letters or digits, e.g. "uswdlc". */
export const isBranchCode = (value: string) => /^[a-z0-9]{6}$/.test(value);

/** The ten national digits of a U.S. number, without punctuation or the +1 country code. */
export function usPhoneDigits(input: string | null | undefined): string {
  return (input ?? '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
}

/** NANP: area code and exchange each start with 2-9. */
export const isUsPhone = (digits: string) => /^[2-9]\d{2}[2-9]\d{6}$/.test(digits);
