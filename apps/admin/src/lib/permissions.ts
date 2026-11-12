// Who may do what in the console. The backend enforces these rules; this table
// only decides what the console shows and which requests it makes.
//
// MUST MATCH backend/src/auth/admin-roles.ts. The backend is a separate package
// and cannot be imported, so the role groups are repeated here under the same
// names, and permissions.test.ts fails when the two files disagree. Each
// capability names the group the backend puts on the route(s) listed beside it.

export const ADMIN_ROLES = ['SUPER_ADMIN', 'COMPLIANCE_OFFICER', 'MANAGER', 'EDITOR', 'REGIONAL_OFFICER', 'AUDITOR'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

const ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  COMPLIANCE_OFFICER: 'Compliance Officer',
  MANAGER: 'Manager',
  EDITOR: 'Editor',
  REGIONAL_OFFICER: 'Regional Officer',
  AUDITOR: 'Auditor (read-only)',
};

export function roleLabel(role: string): string {
  return (
    ROLE_LABELS[role as AdminRole] ??
    role.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
  );
}

type RoleGroup = readonly AdminRole[];

const SUPER_ADMIN_ONLY: RoleGroup = ['SUPER_ADMIN'];
const COMPLIANCE: RoleGroup = ['SUPER_ADMIN', 'COMPLIANCE_OFFICER'];
const COMPLIANCE_AND_AUDIT: RoleGroup = [...COMPLIANCE, 'AUDITOR'];
const SUPER_ADMIN_AND_MANAGER: RoleGroup = ['SUPER_ADMIN', 'MANAGER'];
const OPERATIONS: RoleGroup = [...COMPLIANCE, 'MANAGER'];
const CONTENT: RoleGroup = [...OPERATIONS, 'EDITOR'];
const FIELD: RoleGroup = [...OPERATIONS, 'REGIONAL_OFFICER'];
const FIELD_AND_AUDIT: RoleGroup = [...FIELD, 'AUDITOR'];
const STAFF: RoleGroup = [...CONTENT, 'REGIONAL_OFFICER'];
const ANY_ADMIN: RoleGroup = ADMIN_ROLES;

/** The backend's role groups, by the names it gives them. */
export const ROLE_GROUPS = {
  SUPER_ADMIN_ONLY,
  COMPLIANCE,
  COMPLIANCE_AND_AUDIT,
  SUPER_ADMIN_AND_MANAGER,
  OPERATIONS,
  CONTENT,
  FIELD,
  FIELD_AND_AUDIT,
  STAFF,
  ANY_ADMIN,
};

export const CAPABILITIES = {
  // admin/dashboard/summary, admin/search, admin/agent-profile/:id
  viewDashboard: STAFF,
  // admin/analytics/summary
  viewAnalytics: OPERATIONS,

  // admin/agent-applications: list, export.xlsx, :id/pdf
  viewApplications: FIELD,
  // …/:id/applicant, details, address, archive, unarchive
  editApplications: OPERATIONS,
  // …/:id/status, DELETE :id
  decideApplications: COMPLIANCE,
  // DELETE …/:id/force
  hardDeleteApplications: SUPER_ADMIN_ONLY,
  // admin/teller-applications: list
  viewTellerApplications: OPERATIONS,
  // PATCH admin/teller-applications/:id
  decideTellerApplications: COMPLIANCE,

  // admin/agent-dd: list, :id, :id/pdf, :id/application.pdf
  viewDDFiles: FIELD,
  // admin/agent-dd/dashboard
  viewDDSummary: OPERATIONS,
  // admin/agent-dd: create, :id/documents/:code, signatures
  editDDFiles: OPERATIONS,
  // admin/agent-dd/:id/stage, risk, review, branch-code
  manageDDLifecycle: COMPLIANCE,
  // admin/agent-dd/:id/risk-assessments: list and create
  assessRisk: FIELD,

  // admin/agent-dd/branches, admin/agent-dd/users/*, admin/regional-offices list
  viewBranches: OPERATIONS,
  // admin/regional-offices: create, update
  manageRegionalOffices: COMPLIANCE,
  // DELETE admin/regional-offices/:id
  deleteRegionalOffices: SUPER_ADMIN_ONLY,

  // cms/forms: all-submissions, submissions/:id/status, note
  viewSubmissions: CONTENT,
  // cms/forms/submissions/:id: reply, archive, unarchive, delete
  manageSubmissions: OPERATIONS,

  // cms/news, cms/network, cms/partners: admin list, create, update
  editContent: CONTENT,
  // DELETE on cms/news, cms/network, cms/partners
  deleteContent: SUPER_ADMIN_AND_MANAGER,
  // admin/locations: every route, including import
  manageLocations: OPERATIONS,
  // cms/nav/admin
  viewNavigation: CONTENT,
  // cms/nav: create, update
  editNavigation: OPERATIONS,
  // DELETE cms/nav/:id
  deleteNavigation: SUPER_ADMIN_ONLY,

  // GET cms/settings
  viewSettings: CONTENT,
  // PUT cms/settings/:key
  editSettings: OPERATIONS,
  // admin/system/status
  viewSystemSettings: SUPER_ADMIN_ONLY,
  // admin/auth/users/*
  manageUsers: SUPER_ADMIN_ONLY,
  // admin/audit
  viewAuditLog: COMPLIANCE_AND_AUDIT,

  // admin/requests: every route
  manageRequests: FIELD,

  // admin/training/courses list, certificate/course/:id/preview
  viewCourses: ANY_ADMIN,
  // admin/training/courses/:id
  viewCourseContent: CONTENT,
  // admin/training: course, section and lesson create/update, section and lesson delete
  editCourses: OPERATIONS,
  // DELETE admin/training/courses/:id
  deleteCourses: COMPLIANCE,
  // admin/training/assignments: list, create, update
  manageAssignments: OPERATIONS,
  // admin/agents
  listPortalUsers: COMPLIANCE,
  // admin/training: compliance, report, completions, exceptions list, evidence.csv/.pdf
  viewTrainingRecords: FIELD_AND_AUDIT,
  // POST admin/training/exceptions
  requestTrainingExceptions: FIELD,
  // PATCH admin/training/exceptions/:id/decision
  decideTrainingExceptions: COMPLIANCE,
  // admin/training/certificate*, except the per-course preview
  editCertificates: COMPLIANCE,
  // admin/training/resources list
  viewTrainingResources: CONTENT,
  // admin/training/resources: create, update
  editTrainingResources: OPERATIONS,
  // DELETE admin/training/resources/:id
  deleteTrainingResources: COMPLIANCE,
} satisfies Record<string, RoleGroup>;

export type Capability = keyof typeof CAPABILITIES;

export function can(user: { role: string }, capability: Capability): boolean {
  return (CAPABILITIES[capability] as readonly string[]).includes(user.role);
}
