import { Injectable } from '@nestjs/common';
import { AgentUser } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { STAFF_STATUS, StaffRole, leftoverPasswordHash } from './branch-staff';

export interface StaffRecord {
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  branchCode: string;
  role: StaffRole;
  /** Whether a person already on the roster under this email takes `role`, or keeps the one they have. */
  existingRecordTakesRole: boolean;
}

/**
 * The roster of people working at each branch: its principal and its tellers.
 * These are records the company keeps; nobody on the roster signs in anywhere.
 */
@Injectable()
export class BranchStaffService {
  constructor(private prisma: PrismaService) {}

  /**
   * Puts a person on a branch's roster. Someone already on the roster under
   * the email is moved to the branch and marked active again.
   */
  async record(request: StaffRecord): Promise<{ user: AgentUser; created: boolean }> {
    const { existingRecordTakesRole, ...person } = request;
    const { email, branchCode, role } = person;
    const status = STAFF_STATUS.ACTIVE;

    const existing = await this.prisma.agentUser.findUnique({ where: { email } });
    if (existing) {
      const user = await this.prisma.agentUser.update({
        where: { id: existing.id },
        data: { branchCode, ...(existingRecordTakesRole ? { role } : {}), status, active: true },
      });
      return { user, created: false };
    }

    const user = await this.prisma.agentUser.create({
      data: { ...person, status, active: true, passwordHash: leftoverPasswordHash() },
    });
    return { user, created: true };
  }

  /** Marks everyone on a branch inactive; the register shows them greyed out. */
  async markBranchInactive(branchCode: string): Promise<void> {
    await this.prisma.agentUser.updateMany({ where: { branchCode }, data: { active: false } });
  }
}
