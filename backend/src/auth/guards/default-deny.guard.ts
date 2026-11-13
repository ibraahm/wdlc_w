import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { RolesGuard } from './roles.guard';

// Matches Nest's internal GUARDS_METADATA constant ('__guards__'), the key under
// which @UseGuards() records a route's guards. Declared locally to avoid a deep
// subpath import.
const GUARDS_METADATA = '__guards__';

/**
 * Global "fail closed" gate. Every route must be either explicitly public
 * (@Public()) or explicitly protected by a route/controller guard (@UseGuards).
 * Anything else - e.g. a new controller where someone forgot the auth guard -
 * is denied by default, so a missing guard can never silently expose an
 * endpoint. A route that declares @Roles() without RolesGuard is denied too,
 * since the role list would otherwise be ignored. This does NOT authenticate
 * anything itself; the real JWT/role guards still run for protected routes.
 */
@Injectable()
export class DefaultDenyGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') return true;

    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) return true;

    const guards: unknown[] = targets.flatMap((t) => Reflect.getMetadata(GUARDS_METADATA, t) ?? []);
    const roles = this.reflector.getAllAndOverride<unknown[]>(ROLES_KEY, targets);
    const rolesEnforced = !roles?.length || guards.includes(RolesGuard);
    if (guards.length > 0 && rolesEnforced) return true;

    throw new ForbiddenException('This endpoint is not accessible.');
  }
}
