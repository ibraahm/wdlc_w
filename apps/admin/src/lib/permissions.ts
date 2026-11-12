// Who may do what in the console. The backend enforces the same rules; this
// table only decides what the console shows.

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

const SUPER_ADMIN: AdminRole[] = ['SUPER_ADMIN'];
const COMPLIANCE: AdminRole[] = ['SUPER_ADMIN', 'COMPLIANCE_OFFICER'];
const OPERATIONS: AdminRole[] = [...COMPLIANCE, 'MANAGER'];
const FIELD: AdminRole[] = [...OPERATIONS, 'REGIONAL_OFFICER'];

const CAPABILITIES = {
  manageUsers: SUPER_ADMIN,
  viewSystemSettings: SUPER_ADMIN,
  hardDeleteApplications: SUPER_ADMIN,
  approveApplications: COMPLIANCE,
  manageDDLifecycle: COMPLIANCE,
  manageRegionalOffices: COMPLIANCE,
  decideTrainingExceptions: COMPLIANCE,
  editCertificates: COMPLIANCE,
  manageApplications: OPERATIONS,
  viewTellerApplications: OPERATIONS,
  assessRisk: FIELD,
  requestTrainingExceptions: FIELD,
  viewAuditLog: [...COMPLIANCE, 'AUDITOR'],
} satisfies Record<string, AdminRole[]>;

export type Capability = keyof typeof CAPABILITIES;

export function can(user: { role: string }, capability: Capability): boolean {
  return (CAPABILITIES[capability] as string[]).includes(user.role);
}

/** Regional officers work from a reduced, region-scoped menu. */
export const isRegionalOfficer = (user: { role: string }) => user.role === 'REGIONAL_OFFICER';
