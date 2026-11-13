// The NEXT_PUBLIC_ values, which Next inlines into the browser bundle at build
// time. Safe to import from client components and the edge middleware.

/** This site's public origin, without a trailing slash. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://worlddirectlink.com';

/** Freshdesk chat widget id; the widget is off when unset. next.config.mjs reads the same variable for the CSP. */
export const FRESHDESK_WIDGET_ID = process.env.NEXT_PUBLIC_FRESHDESK_WIDGET_ID;
