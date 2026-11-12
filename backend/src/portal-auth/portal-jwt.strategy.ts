import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';
import { AgentAuthUser } from '../auth/decorators/current-user.decorator';
import { PORTAL_JWT_STRATEGY } from '../auth/guards/jwt-auth.guards';
import { JWT_AUDIENCE_AGENT } from '../common/security.constants';
import { mayUseSession } from '../agent-accounts/agent-account';
import { assertNotLocked, assertPortal, bearerJwtOptions } from '../credential-auth/jwt-strategy.util';

interface AgentJwtPayload {
  sub: string;
  email: string;
  portal: 'agent';
}

@Injectable()
export class PortalJwtStrategy extends PassportStrategy(Strategy, PORTAL_JWT_STRATEGY) {
  constructor(private prisma: PrismaService, config: AppConfig) {
    super(bearerJwtOptions(config.agentJwtSecret, JWT_AUDIENCE_AGENT));
  }

  async validate(payload: AgentJwtPayload): Promise<AgentAuthUser> {
    assertPortal(payload, 'agent');
    const agent = await this.prisma.agentUser.findUnique({ where: { id: payload.sub } });
    if (!agent || !mayUseSession(agent)) {
      throw new UnauthorizedException('Account not found, inactive, or email not verified');
    }
    assertNotLocked(agent);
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
