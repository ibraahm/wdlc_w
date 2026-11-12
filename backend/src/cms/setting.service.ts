import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { SiteSettingsStore } from '../common/site-settings.store';

@Injectable()
export class SettingService {
  constructor(private prisma: PrismaService, private audit: AuditService, private store: SiteSettingsStore) {}

  /** Every setting with its value still JSON-encoded, as the admin and public sites expect. */
  async getAll(): Promise<{ key: string; value: string }[]> {
    const rows = await this.prisma.siteSetting.findMany({ orderBy: { key: 'asc' } });
    return rows.map((r) => ({ key: r.key, value: r.value }));
  }

  async get(key: string): Promise<unknown> {
    return this.store.get(key);
  }

  async set(key: string, value: unknown, adminId: string) {
    const before = await this.store.get(key);
    await this.store.set(key, value);
    await this.audit.log({ action: 'setting.set', adminId, entity: 'SiteSetting', entityId: key, before, after: value });
    return { key, value };
  }

  async delete(key: string, adminId: string) {
    await this.prisma.siteSetting.delete({ where: { key } });
    await this.audit.log({ action: 'setting.delete', adminId, entity: 'SiteSetting', entityId: key });
    return { ok: true };
  }
}
