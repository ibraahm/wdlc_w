import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

/** Where a request came from, as recorded on audit entries and signatures. */
export interface RequestMeta {
  ip?: string;
  userAgent?: string;
}

// `req.ip` honours the `trust proxy` setting from main.ts. The raw
// X-Forwarded-For header is never parsed here: its left-most entry is
// client-spoofable.
export const ReqMeta = createParamDecorator((_data: unknown, ctx: ExecutionContext): RequestMeta => {
  const req = ctx.switchToHttp().getRequest<Request>();
  return { ip: req.ip, userAgent: req.headers['user-agent'] };
});
