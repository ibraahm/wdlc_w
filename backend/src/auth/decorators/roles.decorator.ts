import { SetMetadata } from '@nestjs/common';
import { AdminRole } from '../admin-roles';

export const ROLES_KEY = 'roles';
/** Narrows a route inside an @AdminAccess() controller to the given roles. */
export const Roles = (roles: readonly AdminRole[]) => SetMetadata(ROLES_KEY, roles);
