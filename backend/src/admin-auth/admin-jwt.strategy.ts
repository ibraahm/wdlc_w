import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';
import { RETIRED_ROLE_MESSAGE, effectiveRole } from '../auth/effective-role';
import { AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { ADMIN_JWT_STRATEGY } from '../auth/guards/jwt-auth.guards';
import { isLocked } from '../common/lockout.util';
import { JWT_AUDIENCE_ADMIN, JWT_ISSUER } from '../common/security.constants';

interface AdminJwtPayload {
  sub: string;
  email: string;
  role: string;
}

@Injectable()
export class AdminJwtStrategy extends PassportStrategy(Strategy, ADMIN_JWT_STRATEGY) {
  constructor(private prisma: PrismaService, config: AppConfig) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.adminJwtSecret,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE_ADMIN,
    });
  }

  async validate(payload: AdminJwtPayload): Promise<AdminAuthUser> {
    const user = await this.prisma.adminUser.findUnique({ where: { id: payload.sub } });
    if (!user || !user.active) {
      throw new UnauthorizedException('Account inactive or not found');
    }
    // Locked since the token was issued.
    if (isLocked(user.lockedUntil)) throw new UnauthorizedException('Account temporarily locked');
    // Time-bound accounts lose access after their expiry.
    if (user.accessExpiresAt && user.accessExpiresAt < new Date()) {
      throw new UnauthorizedException('Access period has expired');
    }
    // The role is read from the account, not the token, so a role change (or a
    // retired role) applies to sessions that are already open.
    const role = effectiveRole(user.role);
    if (!role) throw new UnauthorizedException(RETIRED_ROLE_MESSAGE);
    return { id: user.id, email: user.email, role, name: user.name };
  }
}
