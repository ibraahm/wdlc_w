// The console's pages: the sidebar sections and their tabs, who sees each, and
// the path prefixes the middleware guards. The paths themselves, and the links
// and query strings screens use to reach one another, are in paths.ts and
// re-exported here.
// Imported by the edge middleware, so keep it free of React and Node imports.
import { can, type Capability } from './permissions';
import { paths } from './paths';

export * from './paths';

/** Reachable without a session; a signed-in visitor is sent on to their landing page. */
export const SIGNED_OUT_PATHS = [paths.login, paths.forgotPassword, paths.resetPassword];

export type NavTab = {
  href: string;
  label: string;
  /** What the backend requires for the page's main data; roles without it don't see the tab. */
  requires: Capability;
};

export type NavIcon = 'dashboard' | 'inbox' | 'globe' | 'settings';
export type NavSection = { label: string; icon: NavIcon; tabs: NavTab[] };

export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Dashboard',
    icon: 'dashboard',
    tabs: [{ href: paths.dashboard, label: 'Overview', requires: 'viewDashboard' }],
  },
  {
    label: 'Inbox',
    icon: 'inbox',
    tabs: [{ href: paths.submissions, label: 'Submissions', requires: 'manageSubmissions' }],
  },
  {
    label: 'Website',
    icon: 'globe',
    tabs: [
      { href: paths.pages, label: 'Pages', requires: 'editContent' },
      { href: paths.news, label: 'News & Press', requires: 'editContent' },
      { href: paths.locations, label: 'Agent Locations', requires: 'manageLocations' },
      { href: paths.navigation, label: 'Menus', requires: 'editContent' },
    ],
  },
  {
    label: 'Settings',
    icon: 'settings',
    tabs: [
      { href: paths.settings, label: 'Website', requires: 'manageSettings' },
      { href: paths.systemSettings, label: 'System', requires: 'viewSystemSettings' },
      { href: paths.users, label: 'Users', requires: 'manageUsers' },
      { href: paths.audit, label: 'Audit Log', requires: 'viewAuditLog' },
    ],
  },
];

/** Pages reached by a link rather than a tab; the account page is open to every signed-in admin. */
const OFF_MENU_PAGES: { href: string; requires?: Capability }[] = [{ href: paths.account }];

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
