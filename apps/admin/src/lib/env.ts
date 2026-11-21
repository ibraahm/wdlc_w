// Environment the server reads (server components, actions, route handlers and
// the edge middleware). Values the browser also needs live in public-env.ts.
import { PUBLIC_WEB_URL } from './public-env';

export const IS_PROD = process.env.NODE_ENV === 'production';

/** Backend API base URL. Server-side only; never reaches the browser. */
export const API_URL = process.env.API_URL || 'http://localhost:4000/api';

/** The public site as this server reaches it (may be an internal host). */
export const WEB_URL_FOR_SERVER = process.env.WEB_URL || PUBLIC_WEB_URL;

/** Must match the web app's REVALIDATE_SECRET. */
export const REVALIDATE_SECRET = process.env.REVALIDATE_SECRET;

/** Public base URL of this console, without a trailing slash ('' in local dev). */
export const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL?.replace(/\/+$/, '') || '';
