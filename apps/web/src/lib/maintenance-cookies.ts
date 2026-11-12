// Cookie names for maintenance mode (see lib/maintenance.ts), kept apart so the
// client-side reminder bar can read them without loading the server-side gate.

export const BYPASS_COOKIE = 'wdl_maint';
export const BYPASS_DAYS = 7;
// Readable (non-httpOnly) marker set while a team member browses the site in
// maintenance mode, so the page can show a "maintenance is on" reminder.
export const VIEWING_COOKIE = 'wdl_maint_view';
