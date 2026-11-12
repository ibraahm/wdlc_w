import { UnauthorizedException } from '@nestjs/common';
import { ExtractJwt, StrategyOptionsWithoutRequest } from 'passport-jwt';
import { isLocked } from '../common/lockout.util';
import { JWT_ISSUER } from '../common/security.constants';

export function bearerJwtOptions({ secret, audience }: { secret: string; audience: string }): StrategyOptionsWithoutRequest {
  return {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    ignoreExpiration: false,
    secretOrKey: secret,
    issuer: JWT_ISSUER,
    audience,
  };
}

/** Rejects an access token minted for the other portal. */
export function assertPortal(payload: { portal?: string }, portal: 'admin' | 'agent'): void {
  if (payload.portal !== portal) throw new UnauthorizedException('Invalid token portal');
}

/** Rejects a session whose account has been locked since the token was issued. */
export function assertNotLocked(account: { lockedUntil: Date | null }): void {
  if (isLocked(account.lockedUntil)) throw new UnauthorizedException('Account temporarily locked');
}
