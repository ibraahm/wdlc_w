import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';
import { AdminRole } from '../auth/admin-roles';
import { AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { ADMIN_JWT_STRATEGY } from '../auth/guards/jwt-auth.guards';
import { JWT_AUDIENCE_ADMIN } from '../common/security.constants';
import { assertNotLocked, assertPortal, bearerJwtOptions } from '../credential-auth/jwt-strategy.util';

interface AdminJwtPayload {
  sub: string;
  email: string;
  role: string;
  portal: 'admin';
}

@Injectable()
export class AdminJwtStrategy extends PassportStrategy(Strategy, ADMIN_JWT_STRATEGY) {
  constructor(private prisma: PrismaService, config: AppConfig) {
    super(bearerJwtOptions(config.adminJwtSecret, JWT_AUDIENCE_ADMIN));
  }

  async validate(payload: AdminJwtPayload): Promise<AdminAuthUser> {
    assertPortal(payload, 'admin');
    const user = await this.prisma.adminUser.findUnique({ where: { id: payload.sub } });
    if (!user || !user.active) {
      throw new UnauthorizedException('Account inactive or not found');
    }
    assertNotLocked(user);
    // Time-bound roles (e.g. AUDITOR) lose access after their expiry.
    if (user.accessExpiresAt && user.accessExpiresAt < new Date()) {
      throw new UnauthorizedException('Access period has expired');
    }
    return { id: user.id, email: user.email, role: user.role as AdminRole, name: user.name, portal: 'admin' };
  }
}
