export const ADMIN_ROLES = ['SUPER_ADMIN', 'COMPLIANCE_OFFICER', 'MANAGER', 'EDITOR', 'REGIONAL_OFFICER', 'AUDITOR'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

type RoleGroup = readonly AdminRole[];

// The recurring access tiers. Routes name a tier instead of spelling out roles,
// so changing who belongs to a tier is one edit here.
export const SUPER_ADMIN_ONLY: RoleGroup = ['SUPER_ADMIN'];
export const COMPLIANCE: RoleGroup = ['SUPER_ADMIN', 'COMPLIANCE_OFFICER'];
export const COMPLIANCE_AND_AUDIT: RoleGroup = [...COMPLIANCE, 'AUDITOR'];
export const SUPER_ADMIN_AND_MANAGER: RoleGroup = ['SUPER_ADMIN', 'MANAGER'];
export const OPERATIONS: RoleGroup = [...COMPLIANCE, 'MANAGER'];
export const CONTENT: RoleGroup = [...OPERATIONS, 'EDITOR'];
export const FIELD: RoleGroup = [...OPERATIONS, 'REGIONAL_OFFICER'];
export const FIELD_AND_AUDIT: RoleGroup = [...FIELD, 'AUDITOR'];
export const STAFF: RoleGroup = [...CONTENT, 'REGIONAL_OFFICER'];
export const ANY_ADMIN: RoleGroup = ADMIN_ROLES;
