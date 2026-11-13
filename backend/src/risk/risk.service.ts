import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { RegionalService } from '../regional/regional.service';
import { DdDocumentsService } from '../agents/dd-documents.service';
import { ActingAdmin } from '../auth/decorators/current-user.decorator';
import { displayName } from '../common/text.util';
import { CreateRiskDto } from './dto/risk.dto';
import { parseJsonColumn } from '../common/json-column';

function ratingFromScore(avg: number): string {
  if (avg >= 2.4) return 'HIGH';
  if (avg >= 1.7) return 'MEDIUM';
  return 'LOW';
}

@Injectable()
export class RiskService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private regional: RegionalService,
    private ddDocuments: DdDocumentsService,
  ) {}

  private async fileInScope(ddFileId: string, admin: ActingAdmin) {
    const file = await this.prisma.agentDDFile.findUnique({
      where: { id: ddFileId },
      select: { id: true, branchCode: true, regionalOfficeId: true },
    });
    if (!file) throw new NotFoundException('DD file not found');
    const scope = await this.regional.scopeFor(admin);
    if (!scope.allows(file.regionalOfficeId)) throw new NotFoundException('DD file not found');
    return file;
  }

  async listForFile(ddFileId: string, admin: ActingAdmin) {
    await this.fileInScope(ddFileId, admin);
    const rows = await this.prisma.riskAssessment.findMany({ where: { ddFileId }, orderBy: { createdAt: 'desc' } });
    return rows.map((r) => ({ ...r, factors: parseJsonColumn<unknown[]>(r.factors, []) }));
  }

  async create(ddFileId: string, dto: CreateRiskDto, admin: ActingAdmin) {
    const file = await this.fileInScope(ddFileId, admin);

    const raw = Array.isArray(dto.factors) ? dto.factors : [];
    const factors = raw
      .filter((f) => f && typeof f.rating === 'number' && f.rating >= 1 && f.rating <= 3)
      .map((f) => ({ key: String(f.key).slice(0, 40), label: String(f.label ?? f.key).slice(0, 160), rating: Math.round(f.rating) }));
    if (factors.length === 0) throw new BadRequestException('Rate at least one risk factor');

    const avg = factors.reduce((n, f) => n + f.rating, 0) / factors.length;
    const score = Math.round((avg / 3) * 100);
    const rating = ratingFromScore(avg);

    const assessor = await this.prisma.adminUser.findUnique({ where: { id: admin.id }, select: { name: true, email: true } });

    const assessment = await this.prisma.riskAssessment.create({
      data: {
        ddFileId,
        branchCode: file.branchCode,
        regionalOfficeId: file.regionalOfficeId,
        factors: JSON.stringify(factors),
        score,
        rating,
        notes: dto.notes ? String(dto.notes).slice(0, 4000) : null,
        assessedBy: displayName(assessor),
      },
    });

    await this.ddDocuments.applyRiskRating(ddFileId, rating, admin.id);

    this.audit.log({
      action: 'agent.dd.risk_assessment', adminId: admin.id, entity: 'AgentDDFile', entityId: ddFileId,
      after: { rating, score },
    });

    return { ...assessment, factors };
  }
}
