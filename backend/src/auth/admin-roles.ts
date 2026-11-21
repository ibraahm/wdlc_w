export const ADMIN_ROLES = ['SUPER_ADMIN', 'EDITOR'] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

type RoleGroup = readonly AdminRole[];

// The access tiers. Routes name a tier instead of spelling out roles, so
// changing who belongs to a tier is one edit here.
export const SUPER_ADMIN_ONLY: RoleGroup = ['SUPER_ADMIN'];
export const STAFF: RoleGroup = ['SUPER_ADMIN', 'EDITOR'];
