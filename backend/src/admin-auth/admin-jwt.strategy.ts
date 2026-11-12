import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';
import { AdminRole } from '../auth/admin-roles';
import { AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { ADMIN_JWT_STRATEGY } from '../auth/guards/jwt-auth.guards';
import { JWT_ISSUER, JWT_AUDIENCE_ADMIN } from '../common/security.constants';

interface AdminJwtPayload {
  sub: string;
  email: string;
  role: string;
  portal: 'admin';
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
    // Reject tokens that were not issued for the admin portal
    if (payload.portal !== 'admin') {
      throw new UnauthorizedException('Invalid token portal');
    }
    const user = await this.prisma.adminUser.findUnique({ where: { id: payload.sub } });
    if (!user || !user.active) {
      throw new UnauthorizedException('Account inactive or not found');
    }
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new UnauthorizedException('Account temporarily locked');
    }
    // Time-bound roles (e.g. AUDITOR) lose access after their expiry.
    if (user.accessExpiresAt && user.accessExpiresAt < new Date()) {
      throw new UnauthorizedException('Access period has expired');
    }
    return { id: user.id, email: user.email, role: user.role as AdminRole, name: user.name, portal: 'admin' };
  }
}
