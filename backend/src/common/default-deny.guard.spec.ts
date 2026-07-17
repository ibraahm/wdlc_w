import 'reflect-metadata';
import { ForbiddenException, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DefaultDenyGuard } from './default-deny.guard';
import { IS_PUBLIC_KEY } from '../auth/decorators/public.decorator';

function makeContext(handler: object, cls: object, type = 'http'): ExecutionContext {
  return {
    getType: () => type,
    getHandler: () => handler,
    getClass: () => cls,
  } as unknown as ExecutionContext;
}

describe('DefaultDenyGuard', () => {
  const guard = new DefaultDenyGuard(new Reflector());

  it('allows a route explicitly marked @Public()', () => {
    const handler = () => undefined;
    const cls = class {};
    Reflect.defineMetadata(IS_PUBLIC_KEY, true, handler);
    expect(guard.canActivate(makeContext(handler, cls))).toBe(true);
  });

  it('allows a route whose controller carries a @UseGuards guard', () => {
    const handler = () => undefined;
    const cls = class {};
    Reflect.defineMetadata('__guards__', [class SomeGuard {}], cls);
    expect(guard.canActivate(makeContext(handler, cls))).toBe(true);
  });

  it('allows a route whose handler carries a @UseGuards guard', () => {
    const handler = () => undefined;
    const cls = class {};
    Reflect.defineMetadata('__guards__', [class SomeGuard {}], handler);
    expect(guard.canActivate(makeContext(handler, cls))).toBe(true);
  });

  it('DENIES a route that is neither @Public() nor guarded (fail closed)', () => {
    const handler = () => undefined;
    const cls = class {};
    expect(() => guard.canActivate(makeContext(handler, cls))).toThrow(ForbiddenException);
  });

  it('ignores non-HTTP execution contexts', () => {
    const handler = () => undefined;
    const cls = class {};
    expect(guard.canActivate(makeContext(handler, cls, 'rpc'))).toBe(true);
  });
});
