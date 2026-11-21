// Where each console page lives, and the links one screen builds for another.
// No imports, so a client component can take a path without the navigation and
// permission tables that routes.ts carries.

export const paths = {
  login: '/login',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  dashboard: '/dashboard',
  submissions: '/submissions',
  news: '/news',
  locations: '/agents',
  navigation: '/navigation',
  settings: '/settings',
  systemSettings: '/settings/system',
  users: '/users',
  audit: '/audit',
  account: '/change-password',
} as const;

/** `query` holds the audit screen's filters and page number. */
export const auditPath = (query: URLSearchParams) => `${paths.audit}${query.size ? `?${query}` : ''}`;

// Query strings one screen writes and another reads. Each has its builder and
// its reader here so the two cannot drift apart.

/** /submissions: the open inbox is the bare path. */
export type SubmissionsView = 'open' | 'closed' | 'archived';
export const submissionsPath = (view: SubmissionsView) =>
  view === 'open' ? paths.submissions : `${paths.submissions}?view=${view}`;
export const readSubmissionsView = (query?: { view?: string }): SubmissionsView =>
  query?.view === 'archived' ? 'archived' : query?.view === 'closed' ? 'closed' : 'open';
