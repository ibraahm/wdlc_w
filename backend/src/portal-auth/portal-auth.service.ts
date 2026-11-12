import { Injectable, BadRequestException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AgentUser } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';
import { AuditService } from '../audit/audit.service';
import { MailService } from '../common/mail.service';
import { RequestMeta } from '../common/request-meta.decorator';
import { hashToken } from '../common/crypto.util';
import { isLocked, CLEAR_LOCKOUT } from '../common/lockout.util';
import { AGENT_AT_EXPIRES, AGENT_RT_DAYS, JWT_AUDIENCE_AGENT } from '../common/security.constants';
import { ACCOUNT_LOCKED_MESSAGE, CredentialAuthService } from '../credential-auth/credential-auth.service';
import { RefreshTokenStore } from '../credential-auth/refresh-token.store';
import { AgentChangePasswordDto } from './dto/portal-auth.dto';

const safeAgent = (a: AgentUser) => ({
  id: a.id,
  email: a.email,
  firstName: a.firstName,
  lastName: a.lastName,
  phone: a.phone,
  status: a.status,
  emailVerified: a.emailVerified,
  mustChangePassword: a.mustChangePassword ?? false,
});

@Injectable()
export class PortalAuthService extends CredentialAuthService<AgentUser> {
  // Completing the emailed setup/reset link proves mailbox control, so the
  // account is verified and activated - the agent can sign in immediately.
  protected readonly onResetAlsoSet = { emailVerified: true, active: true, emailVerifyToken: null, emailVerifyExpiry: null };

  constructor(
    private prisma: PrismaService,
    jwt: JwtService,
    audit: AuditService,
    mail: MailService,
    config: AppConfig,
  ) {
    super(jwt, audit, mail, {
      name: 'agent',
      accounts: prisma.agentUser,
      sessions: new RefreshTokenStore(prisma.agentRefreshToken, 'agentId', AGENT_RT_DAYS),
      accessToken: { secret: config.agentJwtSecret, expiresIn: AGENT_AT_EXPIRES, audience: JWT_AUDIENCE_AGENT },
      googleClientId: config.agentGoogleClientId,
      noGoogleAccountMessage: 'No portal account is linked to this Google email. Contact World Direct Link.',
      accountEntity: 'AgentUser',
    });
  }

  protected claims() {
    return {};
  }

  protected present(agent: AgentUser) {
    return { agent: safeAgent(agent) };
  }

  protected async onSignInRefused(agent: AgentUser, reason: 'BAD_PASSWORD' | 'LOCKED', meta: RequestMeta) {
    await this.logHistory(agent.id, meta, false, reason);
  }

  async verifyEmail(token: string) {
    const agent = await this.prisma.agentUser.findUnique({ where: { emailVerifyToken: hashToken(token) } });
    if (!agent) throw new BadRequestException('Invalid verification token');
    if (agent.emailVerifyExpiry && agent.emailVerifyExpiry < new Date()) {
      throw new BadRequestException('Verification token expired - please request a new one');
    }
    await this.prisma.agentUser.update({
      where: { id: agent.id },
      data: { emailVerified: true, active: true, emailVerifyToken: null, emailVerifyExpiry: null },
    });
    this.record('email_verified', agent.id);
    return { ok: true, message: 'Email verified - you can now sign in.' };
  }

  async login(email: string, password: string, meta: RequestMeta) {
    const agent = await this.checkCredentials(email, password, meta);
    if (!agent.emailVerified) {
      await this.logHistory(agent.id, meta, false, 'EMAIL_NOT_VERIFIED');
      throw new ForbiddenException('Please verify your email before signing in');
    }
    await this.assertActive(agent, meta);

    await this.prisma.agentUser.update({ where: { id: agent.id }, data: { ...CLEAR_LOCKOUT, lastLoginAt: new Date() } });
    await this.logHistory(agent.id, meta, true);
    this.record('login.success', agent.id, meta);
    return { ...(await this.issueTokens(agent, meta)), ...this.present(agent) };
  }

  // Google never bypasses the agent lifecycle - a money-transmitter portal
  // cannot let arbitrary Google users in; the account must exist and be active.
  async loginWithGoogle(credential: string, meta: RequestMeta) {
    const agent = await this.accountForGoogle(credential, meta);
    if (isLocked(agent.lockedUntil)) {
      await this.logHistory(agent.id, meta, false, 'LOCKED');
      throw new UnauthorizedException(ACCOUNT_LOCKED_MESSAGE);
    }
    await this.assertActive(agent, meta);

    // Google has proven mailbox control, so mark the email verified, clear any
    // lockout, and record the login - mirroring a successful password login.
    const verified = { ...agent, emailVerified: true };
    await this.prisma.agentUser.update({
      where: { id: agent.id },
      data: { ...CLEAR_LOCKOUT, emailVerified: true, lastLoginAt: new Date() },
    });
    await this.logHistory(agent.id, meta, true);
    this.record('login.google.success', agent.id, meta);
    return { ...(await this.issueTokens(agent, meta)), ...this.present(verified) };
  }

  // The caller stays signed in: sessions are revoked, then a fresh pair is
  // minted that no longer carries the forced-change flag.
  async changePassword(agentId: string, dto: AgentChangePasswordDto, meta: RequestMeta) {
    const updated = await this.replacePassword(agentId, dto.currentPassword, dto.newPassword);
    return { ok: true, ...(await this.issueTokens(updated, meta)), ...this.present(updated) };
  }

  private async assertActive(agent: AgentUser, meta: RequestMeta) {
    if (agent.active && agent.status !== 'SUSPENDED') return;
    await this.logHistory(agent.id, meta, false, 'ACCOUNT_INACTIVE');
    throw new ForbiddenException('Account is not active - contact support');
  }

  private logHistory(agentId: string, meta: RequestMeta, success: boolean, failReason?: string) {
    return this.prisma.agentLoginHistory.create({
      data: { agentId, ip: meta.ip, userAgent: meta.userAgent, success, failReason },
    });
  }
}
