// Every signed-in route of the console, in one place: the sidebar sections and
// their tabs, who sees each, and the path prefixes the middleware guards.
// Imported by the edge middleware, so keep it free of React and Node imports.
import { can, isRegionalOfficer, type Capability } from './permissions';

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
      { href: '/dashboard', label: 'Overview', regional: true },
      { href: '/analytics', label: 'Visitor Analytics' },
    ],
  },
  {
    label: 'Agents',
    icon: 'store',
    tabs: [
      { href: '/applications', label: 'Applications', regional: true },
      { href: '/agent-dd', label: 'Due Diligence', regional: true },
      { href: '/branches', label: 'Active Agents' },
    ],
  },
  { label: 'Inbox', icon: 'inbox', tabs: [{ href: '/submissions', label: 'Submissions' }] },
  {
    label: 'Website',
    icon: 'globe',
    tabs: [
      { href: '/news', label: 'News & Press' },
      { href: '/agents', label: 'Agent Locations' },
      { href: '/network', label: 'Network Map' },
      { href: '/partners', label: 'Partners' },
      { href: '/navigation', label: 'Menus' },
    ],
  },
  {
    label: 'Settings',
    icon: 'settings',
    tabs: [
      { href: '/settings', label: 'Website' },
      { href: '/settings/applications', label: 'Applications' },
      { href: '/settings/system', label: 'System', requires: 'viewSystemSettings' },
      { href: '/users', label: 'Users' },
      { href: '/audit', label: 'Audit Log', requires: 'viewAuditLog' },
    ],
  },
];

// Agent Requests and Agent Training were fed by the agent portal, which is
// retired (see the archive/portal branch); their pages remain but are off the menu.
export const TRAINING_TABS: NavTab[] = [
  { href: '/training/courses', label: 'Courses' },
  { href: '/training/assignments', label: 'Assignments' },
  { href: '/training/compliance', label: 'Compliance' },
  { href: '/training/exceptions', label: 'Exceptions' },
  { href: '/training/certificate', label: 'Certificate' },
  { href: '/training/resources', label: 'Resources' },
  { href: '/training/reports', label: 'Reports', regional: true },
];

const OFF_MENU_PREFIXES = ['/agent-profile', '/requests', '/training', '/change-password'];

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
