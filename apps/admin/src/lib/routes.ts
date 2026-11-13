// The one place console page paths are written: the sidebar sections and their
// tabs, who sees each, the path prefixes the middleware guards, and the links
// and query strings screens use to reach one another.
// Imported by the edge middleware, so keep it free of React and Node imports.
import { can, type Capability } from './permissions';

export const paths = {
  login: '/login',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  dashboard: '/dashboard',
  analytics: '/analytics',
  applications: '/applications',
  dd: '/agent-dd',
  branches: '/branches',
  submissions: '/submissions',
  news: '/news',
  locations: '/agents',
  network: '/network',
  partners: '/partners',
  navigation: '/navigation',
  settings: '/settings',
  applicationSettings: '/settings/applications',
  systemSettings: '/settings/system',
  users: '/users',
  audit: '/audit',
  account: '/change-password',
  agentProfile: '/agent-profile',
} as const;

/** Reachable without a session; a signed-in visitor is sent on to their landing page. */
export const SIGNED_OUT_PATHS = [paths.login, paths.forgotPassword, paths.resetPassword];

export const ddFilePath = (id: string) => `${paths.dd}/${id}`;
export const agentProfilePath = (id: string) => `${paths.agentProfile}/${id}`;
export const analyticsPath = (days: number) => `${paths.analytics}?days=${days}`;
/** `query` holds the audit screen's filters and page number. */
export const auditPath = (query: URLSearchParams) => `${paths.audit}${query.size ? `?${query}` : ''}`;

/**
 * Where a global-search result opens, from its kind and id. The backend also
 * sends an href; it is ignored so console paths are defined only here.
 */
export function searchResultPath(result: { type: 'Application' | 'DD file' | 'Branch staff' | 'Teller app'; id: string }): string {
  switch (result.type) {
    case 'Application':
      return applicationPath(result.id);
    case 'DD file':
      return agentProfilePath(result.id);
    case 'Branch staff':
      return paths.branches;
    case 'Teller app':
      return tellerApplicationsPath;
  }
}

// Query strings one screen writes and another reads. Each has its builder and
// its reader here so the two cannot drift apart.

/** /applications: the teller list, the archived list, or one application opened. */
export type ApplicationsQuery = { application?: string; view?: string; type?: string };
export const applicationPath = (id: string) => `${paths.applications}?application=${id}`;
export const archivedApplicationsPath = `${paths.applications}?view=archived`;
export const tellerApplicationsPath = `${paths.applications}?type=teller`;
export const readApplicationsQuery = (query?: ApplicationsQuery) => ({
  expandedId: query?.application,
  archived: query?.view === 'archived',
  tellers: query?.type === 'teller',
});

export const regionalOfficesPath = `${paths.branches}?view=offices`;
export const isRegionalOfficesQuery = (query?: { view?: string }) => query?.view === 'offices';

/** /submissions: the open inbox is the bare path. */
export type SubmissionsView = 'open' | 'closed' | 'archived';
export const submissionsPath = (view: SubmissionsView) =>
  view === 'open' ? paths.submissions : `${paths.submissions}?view=${view}`;
export const readSubmissionsView = (query?: { view?: string }): SubmissionsView =>
  query?.view === 'archived' ? 'archived' : query?.view === 'closed' ? 'closed' : 'open';

/** A due-diligence file's business details, carried to the new-location form on /agents. */
export type LocationPrefill = {
  businessName: string;
  addressLine: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  phone: string;
};
export const newLocationPath = (prefill: LocationPrefill) => `${paths.locations}?${new URLSearchParams(prefill)}`;
export function readLocationPrefill(query: { has(key: string): boolean; get(key: string): string | null }): LocationPrefill | null {
  if (!query.has('businessName')) return null;
  const text = (key: keyof LocationPrefill) => query.get(key) ?? '';
  return {
    businessName: text('businessName'),
    addressLine: text('addressLine'),
    city: text('city'),
    state: text('state'),
    zip: text('zip'),
    country: text('country') || 'USA',
    phone: text('phone'),
  };
}

export type NavTab = {
  href: string;
  label: string;
  /** What the backend requires for the page's main data; roles without it don't see the tab. */
  requires: Capability;
};

export type NavIcon = 'dashboard' | 'store' | 'inbox' | 'globe' | 'settings';
export type NavSection = { label: string; icon: NavIcon; tabs: NavTab[] };

export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Dashboard',
    icon: 'dashboard',
    tabs: [
      { href: paths.dashboard, label: 'Overview', requires: 'viewDashboard' },
      { href: paths.analytics, label: 'Visitor Analytics', requires: 'viewAnalytics' },
    ],
  },
  {
    label: 'Agents',
    icon: 'store',
    tabs: [
      { href: paths.applications, label: 'Applications', requires: 'viewApplications' },
      { href: paths.dd, label: 'Due Diligence', requires: 'viewDDFiles' },
      { href: paths.branches, label: 'Active Agents', requires: 'viewBranches' },
    ],
  },
  {
    label: 'Inbox',
    icon: 'inbox',
    tabs: [{ href: paths.submissions, label: 'Submissions', requires: 'viewSubmissions' }],
  },
  {
    label: 'Website',
    icon: 'globe',
    tabs: [
      { href: paths.news, label: 'News & Press', requires: 'editContent' },
      { href: paths.locations, label: 'Agent Locations', requires: 'manageLocations' },
      { href: paths.network, label: 'Network Map', requires: 'editContent' },
      { href: paths.partners, label: 'Partners', requires: 'editContent' },
      { href: paths.navigation, label: 'Menus', requires: 'viewNavigation' },
    ],
  },
  {
    label: 'Settings',
    icon: 'settings',
    tabs: [
      { href: paths.settings, label: 'Website', requires: 'viewSettings' },
      { href: paths.applicationSettings, label: 'Applications', requires: 'viewSettings' },
      { href: paths.systemSettings, label: 'System', requires: 'viewSystemSettings' },
      { href: paths.users, label: 'Users', requires: 'manageUsers' },
      { href: paths.audit, label: 'Audit Log', requires: 'viewAuditLog' },
    ],
  },
];

/** Pages reached by a link rather than a tab; the account page is open to every signed-in admin. */
const OFF_MENU_PAGES: { href: string; requires?: Capability }[] = [
  { href: paths.agentProfile, requires: 'viewDashboard' },
  { href: paths.account },
];

const PAGES: { href: string; requires?: Capability }[] = [
  ...NAV_SECTIONS.flatMap((s) => s.tabs),
  ...OFF_MENU_PAGES,
];

const topLevel = (href: string) => '/' + href.split('/')[1];

/** Path prefixes that need a session. */
export const PROTECTED_PREFIXES = Array.from(new Set(PAGES.map((p) => topLevel(p.href))));

export function tabsFor(user: { role: string }, tabs: NavTab[]): NavTab[] {
  return tabs.filter((t) => can(user, t.requires));
}

/** Whether the role may open the page at `href`; pages beneath a tab (a detail view) ask with the tab's path. */
export function canOpen(user: { role: string }, href: string): boolean {
  const page = PAGES.find((p) => p.href === href);
  if (!page) throw new Error(`No page is registered at ${href}`);
  return !page.requires || can(user, page.requires);
}

/** Where a role starts: its first menu tab, or its own account page when the menu is empty. */
export function landingPath(user: { role: string } | null): string {
  const first = user && tabsFor(user, NAV_SECTIONS.flatMap((s) => s.tabs))[0];
  return first ? first.href : paths.account;
}

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(href + '/');
}
