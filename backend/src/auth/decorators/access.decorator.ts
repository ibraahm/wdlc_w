import { applyDecorators, UseGuards } from '@nestjs/common';
import { AdminRole } from '../admin-roles';
import { AdminJwtAuthGuard, PortalJwtAuthGuard } from '../guards/jwt-auth.guards';
import { RolesGuard } from '../guards/roles.guard';
import { Roles } from './roles.decorator';

/**
 * Requires a signed-in admin, optionally limited to `roles`. Always installs
 * the JWT guard together with RolesGuard, so a @Roles() on any route beneath it
 * is enforced.
 */
export const AdminAccess = (roles?: readonly AdminRole[]) =>
  applyDecorators(UseGuards(AdminJwtAuthGuard, RolesGuard), ...(roles ? [Roles(roles)] : []));

/** Requires a signed-in agent-portal user. */
export const PortalAccess = () => applyDecorators(UseGuards(PortalJwtAuthGuard));
