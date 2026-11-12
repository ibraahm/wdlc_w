import * as bcrypt from 'bcrypt';
import { addHours, addMinutes } from 'date-fns';
import { generateToken, hashToken } from '../common/crypto.util';
import { BCRYPT_ROUNDS, PASSWORD_RESET_MINUTES, SETUP_LINK_HOURS } from '../common/security.constants';

/**
 * A single-use token for an emailed link: `raw` goes in the link, `columns` on
 * the account (only the hash is stored). `resetPassword` redeems both kinds.
 */
function linkToken(expiresAt: Date) {
  const raw = generateToken(32);
  return { raw, columns: { resetToken: hashToken(raw), resetTokenExpiry: expiresAt } };
}

export const resetLinkToken = () => linkToken(addMinutes(new Date(), PASSWORD_RESET_MINUTES));
/** For a new account's first password (admin invite, portal welcome). */
export const setupLinkToken = () => linkToken(addHours(new Date(), SETUP_LINK_HOURS));

/** The hash a new account holds until its owner sets a password: it matches nothing anyone knows. */
export const unusablePasswordHash = (): Promise<string> => bcrypt.hash(generateToken(32), BCRYPT_ROUNDS);
