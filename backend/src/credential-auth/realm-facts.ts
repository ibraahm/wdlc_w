import { JwtModuleOptions } from '@nestjs/jwt';
import { AppConfig } from '../config/app-config';
import {
  ADMIN_AT_EXPIRES,
  AGENT_AT_EXPIRES,
  JWT_AUDIENCE_ADMIN,
  JWT_AUDIENCE_AGENT,
  JWT_ISSUER,
} from '../common/security.constants';

/** What is fixed about one sign-in audience before any account is looked up. */
export interface RealmFacts {
  /** The `portal` claim, the prefix of audit actions, and which audit column names the actor. */
  name: 'admin' | 'agent';
  accessToken: { secret: string; expiresIn: string; audience: string };
  /** Where that audience's frontend takes a password-reset token. */
  resetLink(token: string): string;
  /** Where a new account sets its first password. */
  setupLink(token: string): string;
}

export function adminRealm(config: AppConfig): RealmFacts {
  const resetLink = (token: string) => `${config.adminUrl}/reset-password?token=${token}`;
  return {
    name: 'admin',
    accessToken: { secret: config.adminJwtSecret, expiresIn: ADMIN_AT_EXPIRES, audience: JWT_AUDIENCE_ADMIN },
    resetLink,
    setupLink: resetLink,
  };
}

export function agentRealm(config: AppConfig): RealmFacts {
  const resetLink = (token: string) => `${config.portalUrl}/reset-password?token=${token}`;
  return {
    name: 'agent',
    accessToken: { secret: config.agentJwtSecret, expiresIn: AGENT_AT_EXPIRES, audience: JWT_AUDIENCE_AGENT },
    resetLink,
    setupLink: (token) => `${resetLink(token)}&welcome=1`,
  };
}

/** JwtModule defaults for a realm, so signing and verifying its access tokens needs no per-call options. */
export function realmJwtOptions({ accessToken }: RealmFacts): JwtModuleOptions {
  const { secret, expiresIn, audience } = accessToken;
  return {
    secret,
    signOptions: { expiresIn, issuer: JWT_ISSUER, audience },
    verifyOptions: { issuer: JWT_ISSUER, audience },
  };
}
