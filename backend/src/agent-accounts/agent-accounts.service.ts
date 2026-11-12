import { Injectable } from '@nestjs/common';
import { AgentUser } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { setupLinkToken, unusablePasswordHash } from '../credential-auth/link-token';
import { CLEAR_LOCKOUT } from '../common/lockout.util';
import { branchHandoverPassword } from '../common/password.rules';
import { BCRYPT_ROUNDS } from '../common/security.constants';
import { AGENT_STATUS, AgentRole, VERIFIED_AND_ACTIVE } from './agent-account';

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
  constructor(private prisma: PrismaService) {}

  /**
   * Gives a person a portal login on a branch. An existing account for the
   * email is re-linked to the branch and switched on; otherwise one is created
   * with an unusable password and a setup token. The portal those were for is
   * gone, so no link is emailed and nothing can redeem the token.
   */
  async provision(request: ProvisionRequest): Promise<{ user: AgentUser; created: boolean }> {
    const { existingAccountTakesRole, ...person } = request;
    const { email, branchCode, role } = person;
    const status = AGENT_STATUS.ACTIVE;

    const existing = await this.prisma.agentUser.findUnique({ where: { email } });
    if (existing) {
      const user = await this.prisma.agentUser.update({
        where: { id: existing.id },
        data: { branchCode, ...(existingAccountTakesRole ? { role } : {}), status, active: true },
      });
      return { user, created: false };
    }

    const user = await this.prisma.agentUser.create({
      data: {
        ...person,
        status,
        active: true,
        emailVerified: true,
        passwordHash: await unusablePasswordHash(),
        ...setupLinkToken().columns,
      },
    });
    return { user, created: true };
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
