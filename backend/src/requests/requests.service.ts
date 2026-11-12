import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RegionalService } from '../regional/regional.service';
import { safeHttpUrl } from '../common/sanitize';
import { ActingAdmin } from '../auth/decorators/current-user.decorator';
import { CreateRequestDto, REQUEST_STATUS, REQUEST_STATUSES, REQUEST_TYPE, UpdateRequestDto } from './dto/requests.dto';
import { parseJsonColumn } from '../common/json-column';

type Attachment = { name: string; url: string; kind?: string };

function parseAttachments(input: unknown): string {
  if (input === undefined || input === null) return '[]';
  const arr = Array.isArray(input) ? input : [];
  const clean: Attachment[] = [];
  for (const a of arr as Array<{ name?: unknown; url?: unknown; kind?: unknown } | null>) {
    // Only keep attachments whose URL is a valid http(s) link. This rejects
    // javascript:/data:/file: URLs before they are stored and later rendered
    // as clickable anchors in the admin queue and agent portal.
    const url = a && safeHttpUrl(a.url);
    if (url) {
      clean.push({ name: String(a.name ?? url).slice(0, 200), url: url.slice(0, 1000), kind: a.kind ? String(a.kind).slice(0, 20) : 'link' });
    }
  }
  return JSON.stringify(clean.slice(0, 30));
}

@Injectable()
export class RequestsService {
  constructor(private prisma: PrismaService, private audit: AuditService, private regional: RegionalService) {}

  private async resolveAgentRouting(agentId: string) {
    const user = await this.prisma.agentUser.findUnique({ where: { id: agentId }, select: { branchCode: true } });
    const branchCode = user?.branchCode ?? null;
    let regionalOfficeId: string | null = null;
    if (branchCode) {
      const file = await this.prisma.agentDDFile.findUnique({ where: { branchCode }, select: { regionalOfficeId: true } });
      regionalOfficeId = file?.regionalOfficeId ?? null;
    }
    return { branchCode, regionalOfficeId };
  }

  async createForAgent(agentId: string, dto: CreateRequestDto) {
    if (!dto.subject?.trim()) throw new BadRequestException('A subject is required');
    const { branchCode, regionalOfficeId } = await this.resolveAgentRouting(agentId);
    const request = await this.prisma.agentRequest.create({
      data: {
        agentId,
        branchCode,
        regionalOfficeId,
        type: dto.type || REQUEST_TYPE.OTHER,
        subject: dto.subject.trim().slice(0, 200),
        details: (dto.details ?? '').slice(0, 5000),
        attachments: parseAttachments(dto.attachments),
        status: REQUEST_STATUS.OPEN,
      },
    });
    this.audit.log({ action: 'request.create', agentId, entity: 'AgentRequest', entityId: request.id, after: { type: request.type } });
    return request;
  }

  async listForAgent(agentId: string) {
    const rows = await this.prisma.agentRequest.findMany({ where: { agentId }, orderBy: { updatedAt: 'desc' } });
    return rows.map((r) => ({ ...r, attachments: parseJsonColumn<unknown[]>(r.attachments, []) }));
  }

  async getForAgent(agentId: string, id: string) {
    const r = await this.prisma.agentRequest.findUnique({ where: { id }, include: { messages: { orderBy: { createdAt: 'asc' } } } });
    if (!r || r.agentId !== agentId) throw new NotFoundException('Request not found');
    return { ...r, attachments: parseJsonColumn<unknown[]>(r.attachments, []) };
  }

  async agentMessage(agentId: string, id: string, body: string) {
    if (!body?.trim()) throw new BadRequestException('Message is required');
    const r = await this.prisma.agentRequest.findUnique({ where: { id } });
    if (!r || r.agentId !== agentId) throw new NotFoundException('Request not found');
    const agent = await this.prisma.agentUser.findUnique({ where: { id: agentId }, select: { firstName: true, lastName: true } });
    const msg = await this.prisma.agentRequestMessage.create({
      data: { requestId: id, authorType: 'agent', authorName: agent ? `${agent.firstName} ${agent.lastName}` : null, body: body.trim().slice(0, 5000) },
    });
    // Re-open if the office had asked for info.
    if (r.status === REQUEST_STATUS.NEEDS_INFO) await this.prisma.agentRequest.update({ where: { id }, data: { status: REQUEST_STATUS.IN_REVIEW } });
    return msg;
  }

  // Attach agent name/email to a set of requests (no FK relation defined).
  private async withAgents<R extends { agentId: string; attachments: string }>(rows: R[]) {
    const ids = Array.from(new Set(rows.map((r) => r.agentId)));
    const agents = ids.length
      ? await this.prisma.agentUser.findMany({ where: { id: { in: ids } }, select: { id: true, firstName: true, lastName: true, email: true } })
      : [];
    const byId = new Map(agents.map((a) => [a.id, a]));
    return rows.map((r) => ({
      ...r,
      attachments: parseJsonColumn<unknown[]>(r.attachments, []),
      agent: byId.get(r.agentId) ?? null,
    }));
  }

  async listForOffice(admin: ActingAdmin, status?: string) {
    const scope = await this.regional.scopeFor(admin);
    const where: Prisma.AgentRequestWhereInput = { ...scope.officeWhere() };
    if (status && (REQUEST_STATUSES as readonly string[]).includes(status)) where.status = status;
    const rows = await this.prisma.agentRequest.findMany({ where, orderBy: { updatedAt: 'desc' }, take: 500 });
    return this.withAgents(rows);
  }

  private async assertOfficeAccess(admin: ActingAdmin, request: { regionalOfficeId: string | null }) {
    const scope = await this.regional.scopeFor(admin);
    if (!scope.allows(request.regionalOfficeId)) throw new NotFoundException('Request not found');
  }

  async getForOffice(admin: ActingAdmin, id: string) {
    const r = await this.prisma.agentRequest.findUnique({
      where: { id },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!r) throw new NotFoundException('Request not found');
    await this.assertOfficeAccess(admin, r);
    const [withAgent] = await this.withAgents([r]);
    return { ...withAgent, messages: r.messages };
  }

  async updateForOffice(admin: ActingAdmin, id: string, dto: UpdateRequestDto) {
    const r = await this.prisma.agentRequest.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('Request not found');
    await this.assertOfficeAccess(admin, r);
    const data: { status?: string; assignee?: string | null } = {};
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.assignee !== undefined) data.assignee = dto.assignee || null;
    const updated = await this.prisma.agentRequest.update({ where: { id }, data });
    this.audit.log({ action: 'request.update', adminId: admin.id, entity: 'AgentRequest', entityId: id, after: data });
    return updated;
  }

  async officeMessage(admin: ActingAdmin, id: string, body: string, authorName?: string) {
    if (!body?.trim()) throw new BadRequestException('Message is required');
    const r = await this.prisma.agentRequest.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('Request not found');
    await this.assertOfficeAccess(admin, r);
    const msg = await this.prisma.agentRequestMessage.create({
      data: { requestId: id, authorType: 'office', authorName: authorName ?? null, body: body.trim().slice(0, 5000) },
    });
    this.audit.log({ action: 'request.message', adminId: admin.id, entity: 'AgentRequest', entityId: id });
    return msg;
  }
}
