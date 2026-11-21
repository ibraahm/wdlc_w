import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

/** The SiteSetting key/value table. Values are stored as JSON text. */
@Injectable()
export class SettingService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  /** Every setting with its value still JSON-encoded, as the admin and public sites expect. */
  async getAll(): Promise<{ key: string; value: string }[]> {
    const rows = await this.prisma.siteSetting.findMany({ orderBy: { key: 'asc' } });
    return rows.map((r) => ({ key: r.key, value: r.value }));
  }

  async get(key: string): Promise<unknown> {
    const row = await this.prisma.siteSetting.findUnique({ where: { key } });
    return row ? JSON.parse(row.value) : null;
  }

  async set(key: string, value: unknown, adminId: string) {
    const before = await this.get(key);
    const serialized = JSON.stringify(value);
    await this.prisma.siteSetting.upsert({ where: { key }, update: { value: serialized }, create: { key, value: serialized } });
    this.audit.log({ action: 'setting.set', adminId, entity: 'SiteSetting', entityId: key, before, after: value });
    return { key, value };
  }

  async delete(key: string, adminId: string) {
    await this.prisma.siteSetting.delete({ where: { key } });
    this.audit.log({ action: 'setting.delete', adminId, entity: 'SiteSetting', entityId: key });
    return { ok: true };
  }
}
