import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AgentAccountsService } from '../agent-accounts/agent-accounts.service';
import { RequestMeta } from '../common/request-meta.decorator';
import { SubmitTellerDto, TELLER_STATUS, UpdateTellerDto } from './dto/teller.dto';
import { HumanVerifiedDto } from '../common/dto/human-verified.dto';
import { DD_STAGE } from './dd-catalog';

/**
 * Teller (branch employee) applications. A teller applies against an existing
 * agent branch code; compliance runs the background check, can correct the
 * branch code, and approval issues a portal login (TELLER role) via the same
 * one-time setup-link flow used for principals.
 */
@Injectable()
export class TellersService {
  constructor(private prisma: PrismaService, private audit: AuditService, private accounts: AgentAccountsService) {}

  async submit(data: Omit<SubmitTellerDto, keyof HumanVerifiedDto>, meta: RequestMeta) {
    // Only staff of a live branch can apply. Business owners often land here by
    // mistake, so point them to the agent application instead.
    const branch = await this.prisma.agentDDFile.findUnique({ where: { branchCode: data.branchCode.trim().toLowerCase() } });
    if (!branch || branch.stage !== DD_STAGE.ACTIVE) {
      throw new BadRequestException(
        "That branch code doesn't match an active World Direct Link location. This form is only for employees of an existing location - if you want to offer World Direct Link at your business, apply to become an agent instead.",
      );
    }
    return this.prisma.tellerApplication.create({
      data: { ...data, signatureIp: meta.ip, signatureUserAgent: meta.userAgent },
    });
  }

  list(status?: string) {
    return this.prisma.tellerApplication.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
    });
  }

  async update(id: string, data: UpdateTellerDto, adminId: string) {
    const app = await this.prisma.tellerApplication.findUnique({ where: { id } });
    if (!app) throw new NotFoundException('Teller application not found');

    if (data.status === TELLER_STATUS.APPROVED) {
      const branchCode = data.branchCode ?? app.branchCode;
      // Tellers may only be approved into a real, active branch.
      const branch = await this.prisma.agentDDFile.findUnique({ where: { branchCode } });
      if (!branch) throw new BadRequestException(`No agent branch with code ${branchCode}`);
      if (branch.stage !== DD_STAGE.ACTIVE) throw new BadRequestException(`Branch ${branchCode} is not ACTIVE (${branch.stage})`);
      const { user, created } = await this.accounts.provision({
        email: app.email,
        firstName: app.firstName,
        lastName: app.lastName,
        phone: app.phone,
        branchCode,
        role: 'TELLER',
        existingAccountTakesRole: true,
      });
      if (created) {
        this.audit.log({ action: 'teller.portal.provisioned', adminId, entity: 'AgentUser', entityId: user.id, after: { branchCode } });
      }
    }

    const updated = await this.prisma.tellerApplication.update({
      where: { id },
      data: { ...(data.branchCode ? { branchCode: data.branchCode } : {}), ...(data.status ? { status: data.status } : {}) },
    });
    this.audit.log({ action: 'teller.application.update', adminId, entity: 'TellerApplication', entityId: id, before: { status: app.status, branchCode: app.branchCode }, after: data });
    return updated;
  }
}
