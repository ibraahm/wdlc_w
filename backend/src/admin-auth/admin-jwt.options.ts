import { JwtModuleOptions } from '@nestjs/jwt';
import { AppConfig } from '../config/app-config';
import { ADMIN_AT_EXPIRES, JWT_AUDIENCE_ADMIN, JWT_ISSUER } from '../common/security.constants';

/** How admin access tokens are signed and verified; the JwtModule default, so neither needs per-call options. */
export function adminJwtOptions(config: AppConfig): JwtModuleOptions {
  return {
    secret: config.adminJwtSecret,
    signOptions: { expiresIn: ADMIN_AT_EXPIRES, issuer: JWT_ISSUER, audience: JWT_AUDIENCE_ADMIN },
    verifyOptions: { issuer: JWT_ISSUER, audience: JWT_AUDIENCE_ADMIN },
  };
}
