// The one place console page paths are written: the sidebar sections and their
// tabs, who sees each, the path prefixes the middleware guards, and the links
// and query strings screens use to reach one another.
// Imported by the edge middleware, so keep it free of React and Node imports.
import { can, isRegionalOfficer, type Capability } from './permissions';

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
  requests: '/requests',
  training: '/training',
  trainingCourses: '/training/courses',
  trainingAssignments: '/training/assignments',
  trainingCompliance: '/training/compliance',
  trainingExceptions: '/training/exceptions',
  trainingCertificate: '/training/certificate',
  trainingResources: '/training/resources',
  trainingReports: '/training/reports',
} as const;

/** Reachable without a session; a signed-in visitor is sent on to the dashboard. */
export const SIGNED_OUT_PATHS = [paths.login, paths.forgotPassword, paths.resetPassword];

export const ddFilePath = (id: string) => `${paths.dd}/${id}`;
export const agentProfilePath = (id: string) => `${paths.agentProfile}/${id}`;
export const courseCertificatePath = (courseId: string) => `${paths.trainingCertificate}/course/${courseId}`;
export const analyticsPath = (days: number) => `${paths.analytics}?days=${days}`;
/** `query` holds the audit screen's filters and page number. */
export const auditPath = (query: URLSearchParams) => `${paths.audit}${query.size ? `?${query}` : ''}`;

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
  /** Hidden from roles without this capability. */
  requires?: Capability;
  /** Part of the regional officer's reduced menu. */
  regional?: boolean;
};

export type NavIcon = 'dashboard' | 'store' | 'inbox' | 'globe' | 'settings';
export type NavSection = { label: string; icon: NavIcon; tabs: NavTab[] };

export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Dashboard',
    icon: 'dashboard',
    tabs: [
      { href: paths.dashboard, label: 'Overview', regional: true },
      { href: paths.analytics, label: 'Visitor Analytics' },
    ],
  },
  {
    label: 'Agents',
    icon: 'store',
    tabs: [
      { href: paths.applications, label: 'Applications', regional: true },
      { href: paths.dd, label: 'Due Diligence', regional: true },
      { href: paths.branches, label: 'Active Agents' },
    ],
  },
  { label: 'Inbox', icon: 'inbox', tabs: [{ href: paths.submissions, label: 'Submissions' }] },
  {
    label: 'Website',
    icon: 'globe',
    tabs: [
      { href: paths.news, label: 'News & Press' },
      { href: paths.locations, label: 'Agent Locations' },
      { href: paths.network, label: 'Network Map' },
      { href: paths.partners, label: 'Partners' },
      { href: paths.navigation, label: 'Menus' },
    ],
  },
  {
    label: 'Settings',
    icon: 'settings',
    tabs: [
      { href: paths.settings, label: 'Website' },
      { href: paths.applicationSettings, label: 'Applications' },
      { href: paths.systemSettings, label: 'System', requires: 'viewSystemSettings' },
      { href: paths.users, label: 'Users' },
      { href: paths.audit, label: 'Audit Log', requires: 'viewAuditLog' },
    ],
  },
];

// Agent Requests and Agent Training were fed by the agent portal, which is
// retired (see the archive/portal branch); their pages remain but are off the menu.
export const TRAINING_TABS: NavTab[] = [
  { href: paths.trainingCourses, label: 'Courses' },
  { href: paths.trainingAssignments, label: 'Assignments' },
  { href: paths.trainingCompliance, label: 'Compliance' },
  { href: paths.trainingExceptions, label: 'Exceptions' },
  { href: paths.trainingCertificate, label: 'Certificate' },
  { href: paths.trainingResources, label: 'Resources' },
  { href: paths.trainingReports, label: 'Reports', regional: true },
];

const OFF_MENU_PREFIXES = [paths.agentProfile, paths.requests, paths.training, paths.account];

const topLevel = (href: string) => '/' + href.split('/')[1];

/** Path prefixes that need a session. */
export const PROTECTED_PREFIXES = Array.from(
  new Set([...NAV_SECTIONS.flatMap((s) => s.tabs.map((t) => topLevel(t.href))), ...OFF_MENU_PREFIXES]),
);

export function tabsFor(user: { role: string }, tabs: NavTab[]): NavTab[] {
  return tabs.filter((t) => (!isRegionalOfficer(user) || t.regional) && (!t.requires || can(user, t.requires)));
}

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(href + '/');
}
