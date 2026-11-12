// The NEXT_PUBLIC_ values, which Next inlines into the browser bundle at build
// time. Safe to import from client components.

/** Address of the public site as a browser reaches it ('' when not configured). */
export const PUBLIC_WEB_URL = process.env.NEXT_PUBLIC_WEB_URL || '';

/** OAuth client id for Google sign-in; the button is hidden when unset. */
export const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_ADMIN_GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
