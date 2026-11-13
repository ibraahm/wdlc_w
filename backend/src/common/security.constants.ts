export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_MINUTES = 15;
// DUMMY_HASH in password.util.ts is hashed at this cost; regenerate it if this changes.
export const BCRYPT_ROUNDS = 12;

// Short: the admin console is sensitive.
export const ADMIN_AT_EXPIRES = '15m';
export const ADMIN_RT_DAYS = 7;

// Emailed link lifetimes. The email copy quotes these.
export const PASSWORD_RESET_MINUTES = 30;
/** Account setup / invite links. */
export const SETUP_LINK_HOURS = 48;

// JWT issuer / audience. Tokens are verified against these in the passport
// strategies so a token minted by another system
// is rejected even if it were somehow signed with a matching secret.
export const JWT_ISSUER = 'wdlc';
export const JWT_AUDIENCE_ADMIN = 'wdlc-admin';

// Short-lived step-up ticket issued after an admin's password (and human check)
// passes, redeemable only for the 2FA code / enrollment step. Its own audience
// means the admin JWT strategy rejects it as a session token.
export const JWT_AUDIENCE_ADMIN_MFA = 'wdlc-admin-mfa';
export const ADMIN_MFA_TICKET_EXPIRES = '10m';
