import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { parseJsonColumn } from '../common/json-column';
import { PUBLISH_STATUS } from '../common/publish-status';

@Injectable()
export class PageService {
  constructor(private prisma: PrismaService) {}

  async findPublished(slug: string) {
    const page = await this.prisma.page.findUnique({ where: { slug } });
    if (!page || page.status !== PUBLISH_STATUS.PUBLISHED) throw new NotFoundException(`Page "${slug}" not found`);
    return { ...page, blocks: parseJsonColumn<unknown[]>(page.blocks, []) };
  }
}
