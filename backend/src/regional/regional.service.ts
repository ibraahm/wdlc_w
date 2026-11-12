import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { ActingAdmin } from '../auth/decorators/current-user.decorator';
import { RegionScope } from './region-scope';
import { csvList } from '../common/text.util';
import { UpsertOfficeDto } from './dto/regional.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class RegionalService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async scopeFor(admin: ActingAdmin): Promise<RegionScope> {
    if (admin.role !== 'REGIONAL_OFFICER') return RegionScope.unrestricted();
    const u = await this.prisma.adminUser.findUnique({ where: { id: admin.id }, select: { regionalOfficeId: true } });
    const office = u?.regionalOfficeId
      ? await this.prisma.regionalOffice.findUnique({ where: { id: u.regionalOfficeId }, select: { id: true, states: true } })
      : null;
    return RegionScope.forOffice(office?.id ?? null, csvList(office?.states), (officeId) => this.branchCodesOf(officeId));
  }

  private async branchCodesOf(officeId: string): Promise<string[]> {
    const files = await this.prisma.agentDDFile.findMany({ where: { regionalOfficeId: officeId }, select: { branchCode: true } });
    return files.map((f) => f.branchCode).filter((code): code is string => !!code);
  }

  // Resolve the active office covering a given state (first match wins).
  async officeForState(state?: string | null): Promise<{ id: string; code: string; name: string } | null> {
    const st = (state ?? '').trim().toUpperCase();
    if (!st) return null;
    const offices = await this.prisma.regionalOffice.findMany({
      where: { active: true },
      select: { id: true, code: true, name: true, states: true },
    });
    return offices.find((o) => csvList(o.states).includes(st)) ?? null;
  }

  async list() {
    const offices = await this.prisma.regionalOffice.findMany({ orderBy: [{ active: 'desc' }, { code: 'asc' }] });
    // Attach a managed-agent count per office for the admin list.
    const counts = await this.prisma.agentDDFile.groupBy({
      by: ['regionalOfficeId'],
      _count: { _all: true },
      where: { regionalOfficeId: { not: null } },
    });
    const byId = new Map(counts.map((c) => [c.regionalOfficeId, c._count._all]));
    return offices.map((o) => ({ ...o, agentCount: byId.get(o.id) ?? 0 }));
  }

  private normStates(states?: string | null): string | null {
    const arr = csvList(states);
    return arr.length ? arr.join(',') : null;
  }

  async create(dto: UpsertOfficeDto, adminId: string) {
    const code = (dto.code ?? '').trim().toUpperCase();
    if (!code) throw new BadRequestException('A code is required');
    const name = dto.name?.trim();
    if (!name) throw new BadRequestException('A name is required');
    const clash = await this.prisma.regionalOffice.findUnique({ where: { code } });
    if (clash) throw new BadRequestException(`Code ${code} is already in use`);
    const office = await this.prisma.regionalOffice.create({
      data: {
        code,
        name,
        states: this.normStates(dto.states),
        contactEmail: dto.contactEmail || null,
        contactPhone: dto.contactPhone || null,
        active: dto.active ?? true,
      },
    });
    await this.audit.log({ action: 'regional.office.create', adminId, entity: 'RegionalOffice', entityId: office.id, after: { code, name: office.name } });
    return office;
  }

  async update(id: string, dto: UpsertOfficeDto, adminId: string) {
    const existing = await this.prisma.regionalOffice.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Regional office not found');
    const data: Prisma.RegionalOfficeUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.states !== undefined) data.states = this.normStates(dto.states);
    if (dto.contactEmail !== undefined) data.contactEmail = dto.contactEmail || null;
    if (dto.contactPhone !== undefined) data.contactPhone = dto.contactPhone || null;
    if (dto.active !== undefined) data.active = dto.active;
    if (dto.code !== undefined) {
      const code = dto.code.trim().toUpperCase();
      const clash = await this.prisma.regionalOffice.findUnique({ where: { code } });
      if (clash && clash.id !== id) throw new BadRequestException(`Code ${code} is already in use`);
      data.code = code;
    }
    const office = await this.prisma.regionalOffice.update({ where: { id }, data });
    await this.audit.log({ action: 'regional.office.update', adminId, entity: 'RegionalOffice', entityId: id, after: data });
    return office;
  }

  async remove(id: string, adminId: string) {
    const existing = await this.prisma.regionalOffice.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Regional office not found');
    // Detach any DD files / users pointing at this office so nothing is orphaned.
    await this.prisma.agentDDFile.updateMany({ where: { regionalOfficeId: id }, data: { regionalOfficeId: null } });
    await this.prisma.adminUser.updateMany({ where: { regionalOfficeId: id }, data: { regionalOfficeId: null } });
    await this.prisma.regionalOffice.delete({ where: { id } });
    await this.audit.log({ action: 'regional.office.delete', adminId, entity: 'RegionalOffice', entityId: id, before: { code: existing.code } });
    return { deleted: true };
  }
}
