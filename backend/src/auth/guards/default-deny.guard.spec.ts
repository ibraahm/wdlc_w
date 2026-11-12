import 'reflect-metadata';
import { CanActivate, ForbiddenException, ExecutionContext, UseGuards } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DefaultDenyGuard } from './default-deny.guard';
import { Public } from '../decorators/public.decorator';
import { Roles } from '../decorators/roles.decorator';
import { AdminAccess, PortalAccess } from '../decorators/access.decorator';
import { COMPLIANCE, SUPER_ADMIN_ONLY } from '../admin-roles';

class SomeGuard implements CanActivate {
  canActivate() {
    return true;
  }
}

class Unguarded {
  open() {}
  @Public() publicRoute() {}
  @UseGuards(SomeGuard) guardedRoute() {}
  @UseGuards(SomeGuard) @Roles(SUPER_ADMIN_ONLY) rolesWithoutRolesGuard() {}
}

@UseGuards(SomeGuard)
class GuardedController {
  route() {}
  @Roles(SUPER_ADMIN_ONLY) rolesWithoutRolesGuard() {}
}

@AdminAccess(COMPLIANCE)
class AdminController {
  route() {}
  @Roles(SUPER_ADMIN_ONLY) narrowed() {}
}

@PortalAccess()
class PortalController {
  route() {}
}

function contextFor<T extends object>(cls: new () => T, method: keyof T, type = 'http'): ExecutionContext {
  return {
    getType: () => type,
    getHandler: () => cls.prototype[method],
    getClass: () => cls,
  } as unknown as ExecutionContext;
}

describe('DefaultDenyGuard', () => {
  const guard = new DefaultDenyGuard(new Reflector());

  it('allows a route explicitly marked @Public()', () => {
    expect(guard.canActivate(contextFor(Unguarded, 'publicRoute'))).toBe(true);
  });

  it('allows a route whose controller carries a @UseGuards guard', () => {
    expect(guard.canActivate(contextFor(GuardedController, 'route'))).toBe(true);
  });

  it('allows a route whose handler carries a @UseGuards guard', () => {
    expect(guard.canActivate(contextFor(Unguarded, 'guardedRoute'))).toBe(true);
  });

  it('allows routes under @AdminAccess() and @PortalAccess(), including @Roles()-narrowed ones', () => {
    expect(guard.canActivate(contextFor(AdminController, 'route'))).toBe(true);
    expect(guard.canActivate(contextFor(AdminController, 'narrowed'))).toBe(true);
    expect(guard.canActivate(contextFor(PortalController, 'route'))).toBe(true);
  });

  it('DENIES a route that is neither @Public() nor guarded (fail closed)', () => {
    expect(() => guard.canActivate(contextFor(Unguarded, 'open'))).toThrow(ForbiddenException);
  });

  it('DENIES a route that declares @Roles() but has no RolesGuard to enforce it', () => {
    expect(() => guard.canActivate(contextFor(Unguarded, 'rolesWithoutRolesGuard'))).toThrow(ForbiddenException);
    expect(() => guard.canActivate(contextFor(GuardedController, 'rolesWithoutRolesGuard'))).toThrow(ForbiddenException);
  });

  it('ignores non-HTTP execution contexts', () => {
    expect(guard.canActivate(contextFor(Unguarded, 'open', 'rpc'))).toBe(true);
  });
});
