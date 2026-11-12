import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';
import { AgentAuthUser } from '../auth/decorators/current-user.decorator';
import { PORTAL_JWT_STRATEGY } from '../auth/guards/jwt-auth.guards';
import { JWT_ISSUER, JWT_AUDIENCE_AGENT } from '../common/security.constants';

interface AgentJwtPayload {
  sub: string;
  email: string;
  portal: 'agent';
}

@Injectable()
export class PortalJwtStrategy extends PassportStrategy(Strategy, PORTAL_JWT_STRATEGY) {
  constructor(private prisma: PrismaService, config: AppConfig) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.agentJwtSecret,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE_AGENT,
    });
  }

  async validate(payload: AgentJwtPayload): Promise<AgentAuthUser> {
    if (payload.portal !== 'agent') {
      throw new UnauthorizedException('Invalid token portal');
    }
    const agent = await this.prisma.agentUser.findUnique({ where: { id: payload.sub } });
    if (!agent || !agent.active || !agent.emailVerified) {
      throw new UnauthorizedException('Account not found, inactive, or email not verified');
    }
    if (agent.lockedUntil && agent.lockedUntil > new Date()) {
      throw new UnauthorizedException('Account temporarily locked');
    }
    return {
      id: agent.id,
      email: agent.email,
      firstName: agent.firstName,
      lastName: agent.lastName,
      status: agent.status,
      portal: 'agent',
    };
  }
}
