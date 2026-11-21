// The NEXT_PUBLIC_ values, which Next inlines into the browser bundle at build
// time. Safe to import from client components.

/** Address of the public site as a browser reaches it ('' when not configured). */
export const PUBLIC_WEB_URL = process.env.NEXT_PUBLIC_WEB_URL || '';
