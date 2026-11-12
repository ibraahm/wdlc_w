import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { sanitizeRichHtml, safeHttpUrl } from '../common/sanitize';
import { CreateNewsPostDto, UpdateNewsPostDto } from './dto/news.dto';
import { Prisma } from '@prisma/client';
import { PUBLISH_STATUS } from '../common/publish-status';

@Injectable()
export class NewsService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  listPublished(category?: string) {
    return this.prisma.newsPost.findMany({
      where: { status: PUBLISH_STATUS.PUBLISHED, ...(category ? { category } : {}) },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      select: { id: true, title: true, slug: true, category: true, summary: true, author: true, imageUrl: true, publishedAt: true, createdAt: true },
    });
  }

  async getPublished(slug: string) {
    const post = await this.prisma.newsPost.findFirst({ where: { slug, status: PUBLISH_STATUS.PUBLISHED } });
    if (!post) throw new NotFoundException(`Post not found`);
    // Defense in depth: sanitize on the way out too, so any row written before
    // sanitize-on-write shipped (or via a direct DB write) is still cleaned
    // before it reaches the public page's dangerouslySetInnerHTML sink.
    return { ...post, body: sanitizeRichHtml(post.body ?? '') };
  }

  listAll(category?: string) {
    return this.prisma.newsPost.findMany({
      where: category ? { category } : {},
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async create(dto: CreateNewsPostDto, adminId: string) {
    const existing = await this.prisma.newsPost.findUnique({ where: { slug: dto.slug } });
    if (existing) throw new ConflictException(`Slug "${dto.slug}" already in use`);
    const post = await this.prisma.newsPost.create({
      data: {
        title: dto.title,
        slug: dto.slug,
        category: dto.category ?? 'NEWS',
        summary: dto.summary ?? null,
        body: sanitizeRichHtml(dto.body ?? ''),
        author: dto.author ?? null,
        imageUrl: dto.imageUrl ? safeHttpUrl(dto.imageUrl) : null,
        status: dto.status ?? PUBLISH_STATUS.DRAFT,
        publishedAt: dto.publishedAt ? new Date(dto.publishedAt) : null,
      },
    });
    this.audit.log({ action: 'news.create', adminId, entity: 'NewsPost', entityId: post.id, after: { title: dto.title } });
    return post;
  }

  async update(id: string, dto: UpdateNewsPostDto, adminId: string) {
    const existing = await this.prisma.newsPost.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Post ${id} not found`);
    if (dto.slug && dto.slug !== existing.slug) {
      const conflict = await this.prisma.newsPost.findUnique({ where: { slug: dto.slug } });
      if (conflict) throw new ConflictException(`Slug "${dto.slug}" already in use`);
    }
    const data: Prisma.NewsPostUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.slug !== undefined) data.slug = dto.slug;
    if (dto.category !== undefined) data.category = dto.category;
    if (dto.summary !== undefined) data.summary = dto.summary;
    if (dto.body !== undefined) data.body = sanitizeRichHtml(dto.body ?? '');
    if (dto.author !== undefined) data.author = dto.author;
    if (dto.imageUrl !== undefined) data.imageUrl = dto.imageUrl ? safeHttpUrl(dto.imageUrl) : null;
    if (dto.status !== undefined) data.status = dto.status;
    if ('publishedAt' in dto) data.publishedAt = dto.publishedAt ? new Date(dto.publishedAt as string) : null;
    const updated = await this.prisma.newsPost.update({ where: { id }, data });
    this.audit.log({ action: 'news.update', adminId, entity: 'NewsPost', entityId: id, after: dto });
    return updated;
  }

  async remove(id: string, adminId: string) {
    const existing = await this.prisma.newsPost.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Post ${id} not found`);
    await this.prisma.newsPost.delete({ where: { id } });
    this.audit.log({ action: 'news.delete', adminId, entity: 'NewsPost', entityId: id });
    return { ok: true };
  }
}
