/** Mirrors IsAdminPassword in backend/src/common/password.rules.ts: a minimum length and no composition rule. */
export const ADMIN_PASSWORD_MIN_LENGTH = 12;
export const ADMIN_PASSWORD_HINT = `At least ${ADMIN_PASSWORD_MIN_LENGTH} characters.`;
export const ADMIN_PASSWORD_TOO_SHORT = `New password must be at least ${ADMIN_PASSWORD_MIN_LENGTH} characters`;
