import { CanActivate, ExecutionContext, Injectable, Type, mixin } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

export const ADMIN_JWT_STRATEGY = 'admin-jwt';
export const PORTAL_JWT_STRATEGY = 'portal-jwt';

/** A Passport JWT guard for one strategy that lets @Public() routes through. */
function createJwtAuthGuard(strategy: string): Type<CanActivate> {
  @Injectable()
  class JwtAuthGuardMixin extends AuthGuard(strategy) {
    constructor(readonly reflector: Reflector) {
      super();
    }

    canActivate(context: ExecutionContext) {
      const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ]);
      if (isPublic) return true;
      return super.canActivate(context);
    }
  }

  return mixin(JwtAuthGuardMixin);
}

export const AdminJwtAuthGuard = createJwtAuthGuard(ADMIN_JWT_STRATEGY);
export const PortalJwtAuthGuard = createJwtAuthGuard(PORTAL_JWT_STRATEGY);
