import { AdminRole } from './admin-roles';

// AdminUser.role is a free string column, and accounts created before the
// console was reduced to two roles still hold the old values.
const ACCESS_BY_STORED_ROLE = new Map<string, AdminRole>([
  ['SUPER_ADMIN', 'SUPER_ADMIN'],
  ['EDITOR', 'EDITOR'],
  ['MANAGER', 'EDITOR'],
  ['COMPLIANCE_OFFICER', 'EDITOR'],
]);

export const RETIRED_ROLE_MESSAGE = "This account's role has been retired. Ask an administrator to assign a new role.";

/**
 * The role an account acts with, given the role stored on it. Null means the
 * account has no access until a Super Admin assigns it a current role.
 */
export function effectiveRole(storedRole: string | null | undefined): AdminRole | null {
  return ACCESS_BY_STORED_ROLE.get(storedRole ?? '') ?? null;
}
