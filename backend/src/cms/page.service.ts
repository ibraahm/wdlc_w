import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PageService {
  constructor(private prisma: PrismaService) {}

  async findPublished(slug: string) {
    const page = await this.prisma.page.findUnique({ where: { slug } });
    if (!page || page.status !== 'PUBLISHED') throw new NotFoundException(`Page "${slug}" not found`);
    return { ...page, blocks: JSON.parse(page.blocks || '[]') };
  }
}
