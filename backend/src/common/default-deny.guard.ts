import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../auth/decorators/public.decorator';

// Matches Nest's internal GUARDS_METADATA constant ('__guards__'), the key under
// which @UseGuards() records a route's guards. Declared locally to avoid a deep
// subpath import.
const GUARDS_METADATA = '__guards__';

/**
 * Global "fail closed" gate. Every route must be either explicitly public
 * (@Public()) or explicitly protected by a route/controller guard (@UseGuards).
 * Anything else - e.g. a new controller where someone forgot the auth guard -
 * is denied by default, so a missing guard can never silently expose an
 * endpoint. This does NOT authenticate anything itself; the real JWT/role
 * guards still run for protected routes.
 */
@Injectable()
export class DefaultDenyGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Non-HTTP contexts (if any) are out of scope for this gate.
    if (context.getType() !== 'http') return true;

    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    // A route carrying its own guard (handler- or controller-level @UseGuards)
    // is explicitly protected - let that guard enforce authentication.
    const handlerGuards = Reflect.getMetadata(GUARDS_METADATA, context.getHandler());
    const classGuards = Reflect.getMetadata(GUARDS_METADATA, context.getClass());
    if ((handlerGuards?.length ?? 0) > 0 || (classGuards?.length ?? 0) > 0) return true;

    // Neither public nor guarded: refuse rather than expose it.
    throw new ForbiddenException('This endpoint is not accessible.');
  }
}
