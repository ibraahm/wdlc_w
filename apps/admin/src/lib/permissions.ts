// Who may do what in the console. The backend enforces these rules; this table
// only decides what the console shows and which requests it makes.
//
// MUST MATCH backend/src/auth/admin-roles.ts. The backend is a separate package
// and cannot be imported, so the role groups are repeated here under the same
// names, and permissions.test.ts fails when the two files disagree. Each
// capability names the group the backend puts on the route(s) listed beside it.

export const ADMIN_ROLES = ['SUPER_ADMIN', 'EDITOR'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

const ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: 'Administrator',
  EDITOR: 'Editor',
};

/** A role's display name; a retired stored role (e.g. AUDITOR) is shown in title case. */
export function roleLabel(role: string): string {
  return (
    ROLE_LABELS[role as AdminRole] ??
    role.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

type RoleGroup = readonly AdminRole[];

const SUPER_ADMIN_ONLY: RoleGroup = ['SUPER_ADMIN'];
const STAFF: RoleGroup = ['SUPER_ADMIN', 'EDITOR'];

/** The backend's role groups, by the names it gives them. */
export const ROLE_GROUPS = { SUPER_ADMIN_ONLY, STAFF };

export const CAPABILITIES = {
  // admin/dashboard/summary
  viewDashboard: STAFF,
  // admin/analytics/summary
  viewAnalytics: STAFF,
  // cms/forms: all-submissions and every action on a submission
  manageSubmissions: STAFF,
  // cms/news, cms/network, cms/partners, cms/nav: every route, delete included
  editContent: STAFF,
  // admin/locations: every route, including import
  manageLocations: STAFF,

  // cms/settings: list and PUT :key
  manageSettings: SUPER_ADMIN_ONLY,
  // admin/system/status
  viewSystemSettings: SUPER_ADMIN_ONLY,
  // admin/auth/users/*
  manageUsers: SUPER_ADMIN_ONLY,
  // admin/audit
  viewAuditLog: SUPER_ADMIN_ONLY,
} satisfies Record<string, RoleGroup>;

export type Capability = keyof typeof CAPABILITIES;

export function can(user: { role: string }, capability: Capability): boolean {
  return (CAPABILITIES[capability] as readonly string[]).includes(user.role);
}
