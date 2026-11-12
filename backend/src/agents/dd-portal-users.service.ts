import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';
import { AuditService } from '../audit/audit.service';
import { AgentAccountsService } from '../agent-accounts/agent-accounts.service';

/** What an admin can do to a branch's portal users from the active-branch register. */
@Injectable()
export class DdPortalUsersService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private accounts: AgentAccountsService,
    private config: AppConfig,
  ) {}

  /**
   * Re-issue a portal account-setup link to a branch user who hasn't completed
   * setup (e.g. never signed in, or the original link expired). Generates a
   * fresh single-use setup token and re-sends the welcome email.
   */
  async resendPortalSetup(userId: string, adminId: string) {
    if (!this.config.agentPortalEnabled) {
      throw new BadRequestException('The agent portal is retired, so there is no setup email to send.');
    }
    const user = await this.prisma.agentUser.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Portal user not found');
    if (!user.branchCode) throw new BadRequestException('User is not assigned to a branch');

    try {
      await this.accounts.resendSetupLink(user, user.branchCode);
    } catch (err) {
      throw new BadRequestException(`Could not send email: ${(err as Error).message}`);
    }
    this.audit.log({ action: 'agent.portal.resend_setup', adminId, entity: 'AgentUser', entityId: userId, after: { email: user.email } });
    return { ok: true };
  }

  /** Manually mark a branch user's email verified and the account active. */
  async verifyPortalUser(userId: string, adminId: string) {
    const user = await this.prisma.agentUser.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Portal user not found');
    await this.accounts.verifyAndActivate(userId);
    this.audit.log({ action: 'agent.portal.verify_activate', adminId, entity: 'AgentUser', entityId: userId, after: { email: user.email } });
    return { ok: true };
  }

  /**
   * Set a portal user's password to the standard branch-based credential
   * (<BRANCHCODE>@2026WDLC) and activate the account, so an admin can hand a
   * working login to an agent or teller. Returns the plaintext exactly once so
   * it can be shared; it is never written to the audit log.
   */
  async generatePortalPassword(userId: string, adminId: string) {
    const user = await this.prisma.agentUser.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Portal user not found');
    if (!user.branchCode) throw new BadRequestException('User is not assigned to a branch');

    const password = await this.accounts.setHandoverPassword(userId, user.branchCode);
    this.audit.log({
      action: 'agent.portal.password_generated', adminId, entity: 'AgentUser', entityId: userId,
      after: { email: user.email, role: user.role, branchCode: user.branchCode },
    });
    return { ok: true, email: user.email, password };
  }
}
