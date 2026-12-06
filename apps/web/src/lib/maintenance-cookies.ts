// Shared by the middleware and the maintenance route handler.

/** Signed team bypass; httpOnly, so only the server reads it. */
export const BYPASS_COOKIE = 'wdl_mx';

/** Set alongside it on a bypassed page load, so the page can say the public sees the notice. */
export const VIEWING_COOKIE = 'wdl_mx_view';

export const BYPASS_DAYS = 7;
