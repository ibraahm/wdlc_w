import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Typed access to the SiteSetting key/value table. Values are stored as JSON
 * text; this is the one place that encodes and decodes them.
 */
@Injectable()
export class SiteSettingsStore {
  constructor(private prisma: PrismaService) {}

  async get<T = unknown>(key: string): Promise<T | null> {
    const row = await this.prisma.siteSetting.findUnique({ where: { key } });
    return row ? (JSON.parse(row.value) as T) : null;
  }

  async set(key: string, value: unknown): Promise<void> {
    const serialized = JSON.stringify(value);
    await this.prisma.siteSetting.upsert({ where: { key }, update: { value: serialized }, create: { key, value: serialized } });
  }

  /** Removes the key if present. */
  async unset(key: string): Promise<void> {
    await this.prisma.siteSetting.deleteMany({ where: { key } });
  }
}
