import { Injectable, Logger } from '@nestjs/common';
import { AgentUser } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { addHours } from 'date-fns';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';
import { MailService } from '../common/mail.service';
import { agentRealm } from '../credential-auth/realm-facts';
import { generateToken, hashToken } from '../common/crypto.util';
import { CLEAR_LOCKOUT } from '../common/lockout.util';
import { branchHandoverPassword } from '../common/password.rules';
import { BCRYPT_ROUNDS, SETUP_LINK_HOURS } from '../common/security.constants';
import { AgentRole, AgentStatus, VERIFIED_AND_ACTIVE } from './agent-account';

export interface ProvisionRequest {
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  branchCode: string;
  role: AgentRole;
  /** Whether an account that already exists for the email takes `role`, or keeps the one it has. */
  existingAccountTakesRole: boolean;
}

/** The agent-portal account lifecycle: issue, activate, hand over, cut off. */
@Injectable()
export class AgentAccountsService {
  private readonly logger = new Logger(AgentAccountsService.name);

  private readonly setupLink: (token: string) => string;

  constructor(private prisma: PrismaService, private mail: MailService, config: AppConfig) {
    this.setupLink = agentRealm(config).setupLink;
  }

  /**
   * Gives a person a portal login on a branch. An existing account for the
   * email is re-linked to the branch and switched on; otherwise one is created
   * with an unusable password and a single-use setup link is emailed. A failed
   * welcome email does not undo the account - the link can be re-sent.
   */
  async provision(request: ProvisionRequest): Promise<{ user: AgentUser; created: boolean }> {
    const { existingAccountTakesRole, ...person } = request;
    const { email, branchCode, role } = person;
    const status: AgentStatus = 'ACTIVE';

    const existing = await this.prisma.agentUser.findUnique({ where: { email } });
    if (existing) {
      const user = await this.prisma.agentUser.update({
        where: { id: existing.id },
        data: { branchCode, ...(existingAccountTakesRole ? { role } : {}), status, active: true },
      });
      return { user, created: false };
    }

    const setup = newSetupToken();
    const user = await this.prisma.agentUser.create({
      data: {
        ...person,
        status,
        active: true,
        emailVerified: true,
        passwordHash: await bcrypt.hash(generateToken(32), BCRYPT_ROUNDS),
        ...setup.columns,
      },
    });
    try {
      await this.mail.sendPortalWelcome(email, this.setupLink(setup.raw), person.firstName, branchCode);
    } catch (err) {
      // Identified by id, not email, to keep PII out of logs.
      this.logger.error(`portal welcome email failed for user ${user.id}: ${(err as Error).message}`);
    }
    return { user, created: true };
  }

  /** Replaces the setup link with a fresh one and emails it. A mail failure propagates; the new link stays stored. */
  async resendSetupLink(user: { id: string; email: string; firstName: string }, branchCode: string): Promise<void> {
    const setup = newSetupToken();
    await this.prisma.agentUser.update({ where: { id: user.id }, data: { ...setup.columns, active: true } });
    await this.mail.sendPortalWelcome(user.email, this.setupLink(setup.raw), user.firstName, branchCode);
  }

  async verifyAndActivate(userId: string): Promise<void> {
    await this.prisma.agentUser.update({ where: { id: userId }, data: VERIFIED_AND_ACTIVE });
  }

  /**
   * Sets the standard branch-based password an admin hands to the user, who
   * must change it at first sign-in. Returns the plaintext; it is stored nowhere.
   */
  async setHandoverPassword(userId: string, branchCode: string): Promise<string> {
    const password = branchHandoverPassword(branchCode);
    await this.prisma.agentUser.update({
      where: { id: userId },
      data: {
        passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
        mustChangePassword: true,
        ...VERIFIED_AND_ACTIVE,
        resetToken: null,
        resetTokenExpiry: null,
        ...CLEAR_LOCKOUT,
      },
    });
    return password;
  }

  /** Cuts portal access for everyone on a branch. */
  async deactivateBranch(branchCode: string): Promise<void> {
    await this.prisma.agentUser.updateMany({ where: { branchCode }, data: { active: false } });
  }
}

function newSetupToken() {
  const raw = generateToken(32);
  return { raw, columns: { resetToken: hashToken(raw), resetTokenExpiry: addHours(new Date(), SETUP_LINK_HOURS) } };
}
