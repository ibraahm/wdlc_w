// Environment the server reads (pages, route handlers and the edge
// middleware), at runtime. Values the browser also needs live in public-env.ts.
//
// No imports: the edge middleware loads this through lib/backend.ts.

export const IS_PROD = process.env.NODE_ENV === 'production';

/** Backend API base URL. Server-side only; never reaches the browser. */
export const API_URL = process.env.API_URL || 'http://localhost:4000/api';

/** Must match the admin app's REVALIDATE_SECRET. */
export const REVALIDATE_SECRET = process.env.REVALIDATE_SECRET;

/** Must match ANALYTICS_INGEST_KEY in the backend. */
export const ANALYTICS_INGEST_KEY = process.env.ANALYTICS_INGEST_KEY;

/** Team password for the maintenance unlock; one shorter than 8 characters is ignored. */
export const MAINTENANCE_PASSWORD = process.env.MAINTENANCE_PASSWORD;
