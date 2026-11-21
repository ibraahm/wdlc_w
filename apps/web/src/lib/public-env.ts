// The NEXT_PUBLIC_ values, which Next inlines into the browser bundle at build
// time. Safe to import from client components.

/** This site's public origin, without a trailing slash. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://worlddirectlink.com';
