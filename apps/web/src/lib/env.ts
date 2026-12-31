// Environment the server reads (pages and route handlers), at runtime. Values
// the browser also needs live in public-env.ts.

export const IS_PROD = process.env.NODE_ENV === 'production';

/** Backend API base URL. Server-side only; never reaches the browser. */
export const API_URL = process.env.API_URL || 'http://localhost:4000/api';

/** Must match the admin app's REVALIDATE_SECRET. */
export const REVALIDATE_SECRET = process.env.REVALIDATE_SECRET;

/**
 * Unlocks the site in a browser while maintenance mode is on, through the
 * notice's team form. Unset (or shorter than 8 characters) means no unlock is
 * offered at all; changing it signs every unlocked browser out.
 */
export const MAINTENANCE_PASSWORD = process.env.MAINTENANCE_PASSWORD;

/**
 * Origin of the admin console (no path, no trailing slash); '' when ADMIN_URL
 * is unset. The page builder's canvas accepts documents from this origin only.
 */
export const ADMIN_ORIGIN = (() => {
  try {
    return new URL(process.env.ADMIN_URL ?? '').origin;
  } catch {
    return '';
  }
})();
