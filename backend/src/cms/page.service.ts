import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
import { Prisma, SitePage } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { AppConfig } from '../config/app-config';
import { enumOf } from '../common/enum-of';
import { parseJsonColumnLenient } from '../common/json-column';
import { AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { BuiltInPageDto, CreatePageDto, PublishPageDto, UpdatePageDto } from './dto/page.dto';
import { cleanPageBlocks } from './page-content';

export const PAGE_STATUSES = ['DRAFT', 'PUBLISHED', 'TRASH'] as const;
const STATUS = enumOf(PAGE_STATUSES);

/**
 * Built-in pages that cannot be switched off: each site's front page.
 * MUST MATCH the `alwaysOn` pages in packages/shared/src/pages/built-in.ts.
 */
export const ALWAYS_ON_PAGES = ['home', 'company'];

/** Revisions kept per page; older ones are deleted as new ones arrive. */
const REVISIONS_KEPT = 30;
const PREVIEW_TOKEN_MINUTES = 60;

type Blocks = Record<string, unknown>[];
type RevisionKind = 'PUBLISH' | 'DRAFT' | 'RESET';

const decode = (column: string | null): Blocks | null => (column === null ? null : parseJsonColumnLenient<Blocks>(column, []));

/** Whether visitors can open the page now. */
function isLive(page: SitePage, now = new Date()): boolean {
  if (page.status !== STATUS.PUBLISHED) return false;
  if (page.builtInKey) return true;
  return page.content !== null && (!page.publishAt || page.publishAt <= now);
}

function summary(page: SitePage) {
  return {
    id: page.id,
    path: page.path,
    builtInKey: page.builtInKey,
    title: page.title,
    status: page.status,
    publishAt: page.publishAt,
    publishedAt: page.publishedAt,
    seoTitle: page.seoTitle,
    seoDescription: page.seoDescription,
    noindex: page.noindex,
    hasContent: page.content !== null,
    hasDraft: page.draft !== null,
    updatedAt: page.updatedAt,
    createdAt: page.createdAt,
    updatedByName: page.updatedByName,
  };
}

const detail = (page: SitePage) => ({ ...summary(page), content: decode(page.content), draft: decode(page.draft) });

@Injectable()
export class PageService {
  constructor(private prisma: PrismaService, private audit: AuditService, private config: AppConfig) {}

  // ── Public reads ───────────────────────────────────────────────────────────

  /** One row per page the console has made or changed, for the website's routing, menus and sitemap. */
  async index() {
    const pages = await this.prisma.sitePage.findMany({ where: { status: { not: STATUS.TRASH } }, orderBy: { path: 'asc' } });
    const now = new Date();
    return pages.map((page) => ({
      path: page.path,
      builtInKey: page.builtInKey,
      title: page.title,
      live: isLive(page, now),
      hasContent: page.content !== null,
      seoTitle: page.seoTitle,
      seoDescription: page.seoDescription,
      noindex: page.noindex,
      updatedAt: page.updatedAt,
    }));
  }

  /** The live blocks of the page at `path`. */
  async content(path: string) {
    const page = path ? await this.prisma.sitePage.findUnique({ where: { path } }) : null;
    if (!page || !isLive(page) || page.content === null) throw new NotFoundException('Page not found');
    // Cleaned again on the way out, so a row written before a rule was added
    // (or straight into the database) still reaches the site clean.
    return { path: page.path, title: page.title, blocks: cleanPageBlocks(decode(page.content)) };
  }

  /** A page as its editor left it, for whoever holds a token the console issued. */
  async preview(token: string) {
    const page = await this.prisma.sitePage.findUnique({ where: { id: this.readPreviewToken(token) } });
    if (!page) throw new NotFoundException('Page not found');
    const blocks = decode(page.draft ?? page.content);
    return {
      path: page.path,
      builtInKey: page.builtInKey,
      title: page.title,
      seoTitle: page.seoTitle,
      seoDescription: page.seoDescription,
      blocks: blocks && cleanPageBlocks(blocks),
    };
  }

  // ── Console ────────────────────────────────────────────────────────────────

  async list() {
    const pages = await this.prisma.sitePage.findMany({ orderBy: { path: 'asc' } });
    return pages.map(summary);
  }

  async get(id: string) {
    return detail(await this.find(id));
  }

  async create(dto: CreatePageDto, user: AdminAuthUser) {
    await this.assertPathFree(dto.path);
    const blocks = dto.blocks ? cleanPageBlocks(dto.blocks) : [];
    const page = await this.prisma.sitePage.create({
      data: {
        path: dto.path,
        title: dto.title.trim(),
        status: STATUS.DRAFT,
        draft: JSON.stringify(blocks),
        seoTitle: dto.seoTitle?.trim() || null,
        seoDescription: dto.seoDescription?.trim() || null,
        ...this.editedBy(user),
      },
    });
    this.audit.log({ action: 'page.create', adminId: user.id, entity: 'SitePage', entityId: page.id, after: { path: page.path, title: page.title } });
    return detail(page);
  }

  /** The row for a page built into the website's code, made the first time the console changes that page. */
  async ensureBuiltIn(dto: BuiltInPageDto, user: AdminAuthUser) {
    const existing = await this.prisma.sitePage.findUnique({ where: { builtInKey: dto.key } });
    if (existing) return detail(existing);
    await this.assertPathFree(dto.path);
    const page = await this.prisma.sitePage.create({
      data: { path: dto.path, builtInKey: dto.key, title: dto.title.trim(), status: STATUS.PUBLISHED, ...this.editedBy(user) },
    });
    return detail(page);
  }

  async update(id: string, dto: UpdatePageDto, user: AdminAuthUser) {
    const page = await this.find(id);
    const data: Prisma.SitePageUpdateInput = { ...this.editedBy(user) };
    if (dto.title !== undefined) data.title = dto.title.trim();
    if (dto.path !== undefined && dto.path !== page.path) {
      if (page.builtInKey) throw new BadRequestException('The address of a built-in page is set in the website’s code');
      await this.assertPathFree(dto.path);
      data.path = dto.path;
    }
    if (dto.seoTitle !== undefined) data.seoTitle = dto.seoTitle.trim() || null;
    if (dto.seoDescription !== undefined) data.seoDescription = dto.seoDescription.trim() || null;
    if (dto.noindex !== undefined) data.noindex = dto.noindex;
    if (dto.blocks !== undefined) {
      const draft = JSON.stringify(cleanPageBlocks(dto.blocks));
      data.draft = draft;
      if (draft !== page.draft) await this.addRevision(page, 'DRAFT', draft, user);
    }
    const updated = await this.prisma.sitePage.update({ where: { id }, data });
    const { blocks, ...settings } = dto;
    this.audit.log({
      action: blocks === undefined ? 'page.update' : 'page.saveDraft',
      adminId: user.id, entity: 'SitePage', entityId: id,
      before: { title: page.title, path: page.path, seoTitle: page.seoTitle, seoDescription: page.seoDescription, noindex: page.noindex },
      after: settings,
    });
    return detail(updated);
  }

  /** Makes the working copy what visitors see: now, or at `publishAt`. On a built-in page this also switches it on. */
  async publish(id: string, dto: PublishPageDto, user: AdminAuthUser) {
    const page = await this.find(id);
    if (page.status === STATUS.TRASH) throw new BadRequestException('Restore the page from the trash first');
    const content = dto.blocks ? JSON.stringify(cleanPageBlocks(dto.blocks)) : page.draft ?? page.content;
    if (!page.builtInKey && (content === null || content === '[]')) {
      throw new BadRequestException('Add something to the page before publishing it');
    }
    const publishAt = dto.publishAt ? new Date(dto.publishAt) : null;
    if (publishAt && page.builtInKey) throw new BadRequestException('Only a page made in the console can be scheduled');
    const now = new Date();
    const scheduled = !!publishAt && publishAt > now;
    // First went live: kept across later edits, unless that time has not come yet.
    const firstLive = page.publishedAt && page.publishedAt <= now ? page.publishedAt : now;
    const changed = content !== null && content !== page.content;
    const updated = await this.prisma.sitePage.update({
      where: { id },
      data: {
        status: STATUS.PUBLISHED,
        content,
        draft: null,
        publishAt: scheduled ? publishAt : null,
        publishedAt: scheduled ? publishAt : firstLive,
        ...this.editedBy(user),
      },
    });
    if (changed) await this.addRevision(page, 'PUBLISH', content, user);
    this.audit.log({
      action: scheduled ? 'page.schedule' : 'page.publish',
      adminId: user.id, entity: 'SitePage', entityId: id,
      before: { status: page.status },
      after: { status: STATUS.PUBLISHED, path: page.path, ...(scheduled ? { publishAt } : {}) },
    });
    return detail(updated);
  }

  /** Throws away saved changes that were never published; what visitors see is untouched. */
  async discardDraft(id: string, user: AdminAuthUser) {
    const page = await this.find(id);
    if (page.draft === null) return detail(page);
    if (!page.builtInKey && page.content === null) throw new BadRequestException('This page has only its draft; move it to the trash instead');
    const updated = await this.prisma.sitePage.update({ where: { id }, data: { draft: null, ...this.editedBy(user) } });
    this.audit.log({ action: 'page.discardDraft', adminId: user.id, entity: 'SitePage', entityId: id, after: { path: page.path } });
    return detail(updated);
  }

  /** Takes the page off the site without deleting anything: a console page goes back to draft, a built-in page is switched off. */
  async unpublish(id: string, user: AdminAuthUser) {
    const page = await this.find(id);
    if (page.builtInKey && ALWAYS_ON_PAGES.includes(page.builtInKey)) {
      throw new BadRequestException('A site’s home page cannot be switched off');
    }
    if (page.status === STATUS.TRASH) throw new BadRequestException('The page is in the trash');
    const updated = await this.prisma.sitePage.update({
      where: { id },
      data: { status: STATUS.DRAFT, publishAt: null, ...this.editedBy(user) },
    });
    this.audit.log({ action: 'page.unpublish', adminId: user.id, entity: 'SitePage', entityId: id, before: { status: page.status }, after: { status: STATUS.DRAFT, path: page.path } });
    return detail(updated);
  }

  async trash(id: string, user: AdminAuthUser) {
    const page = await this.find(id);
    if (page.builtInKey) throw new BadRequestException('A built-in page cannot be deleted; switch it off instead');
    const updated = await this.prisma.sitePage.update({
      where: { id },
      data: { status: STATUS.TRASH, publishAt: null, ...this.editedBy(user) },
    });
    this.audit.log({ action: 'page.trash', adminId: user.id, entity: 'SitePage', entityId: id, before: { status: page.status }, after: { path: page.path } });
    return detail(updated);
  }

  /** Out of the trash, as a draft: it does not go back on the site by itself. */
  async restore(id: string, user: AdminAuthUser) {
    const page = await this.find(id);
    if (page.status !== STATUS.TRASH) throw new BadRequestException('The page is not in the trash');
    const updated = await this.prisma.sitePage.update({ where: { id }, data: { status: STATUS.DRAFT, ...this.editedBy(user) } });
    this.audit.log({ action: 'page.restore', adminId: user.id, entity: 'SitePage', entityId: id, after: { path: page.path } });
    return detail(updated);
  }

  /** Deletes a page for good. Only from the trash, so it always takes two steps. */
  async remove(id: string, user: AdminAuthUser) {
    const page = await this.find(id);
    if (page.builtInKey) throw new BadRequestException('A built-in page cannot be deleted');
    if (page.status !== STATUS.TRASH) throw new BadRequestException('Move the page to the trash first');
    await this.prisma.sitePage.delete({ where: { id } });
    this.audit.log({ action: 'page.delete', adminId: user.id, entity: 'SitePage', entityId: id, before: { path: page.path, title: page.title } });
    return { ok: true };
  }

  /** Puts a built-in page back to the design in the website's code. Its last blocks stay in the revisions. */
  async reset(id: string, user: AdminAuthUser) {
    const page = await this.find(id);
    if (!page.builtInKey) throw new BadRequestException('Only a built-in page has an original design to go back to');
    const last = page.draft ?? page.content;
    if (last !== null) await this.addRevision(page, 'RESET', last, user);
    const updated = await this.prisma.sitePage.update({ where: { id }, data: { content: null, draft: null, ...this.editedBy(user) } });
    this.audit.log({ action: 'page.reset', adminId: user.id, entity: 'SitePage', entityId: id, after: { path: page.path } });
    return detail(updated);
  }

  async revisions(id: string) {
    await this.find(id);
    return this.prisma.sitePageRevision.findMany({
      where: { pageId: id },
      orderBy: { createdAt: 'desc' },
      select: { id: true, kind: true, title: true, authorName: true, createdAt: true },
    });
  }

  /** One revision's blocks, for the builder to load; nothing is saved until the editor saves. */
  async revision(id: string, revisionId: string) {
    const revision = await this.prisma.sitePageRevision.findFirst({ where: { id: revisionId, pageId: id } });
    if (!revision) throw new NotFoundException('Revision not found');
    return { id: revision.id, kind: revision.kind, title: revision.title, createdAt: revision.createdAt, blocks: decode(revision.content) ?? [] };
  }

  async previewToken(id: string) {
    await this.find(id);
    const expires = Date.now() + PREVIEW_TOKEN_MINUTES * 60_000;
    const body = Buffer.from(`${id}.${expires}`).toString('base64url');
    return { token: `${body}.${this.sign(body)}`, expiresAt: new Date(expires) };
  }

  // ── Internals ──────────────────────────────────────────────────────────────

  private async find(id: string): Promise<SitePage> {
    const page = await this.prisma.sitePage.findUnique({ where: { id } });
    if (!page) throw new NotFoundException('Page not found');
    return page;
  }

  private async assertPathFree(path: string) {
    const taken = await this.prisma.sitePage.findUnique({ where: { path } });
    if (!taken) return;
    throw new ConflictException(
      taken.status === STATUS.TRASH
        ? `A page in the trash has the address ${path}. Delete it for good, or pick another address.`
        : `Another page already has the address ${path}`,
    );
  }

  private editedBy(user: AdminAuthUser) {
    return { updatedById: user.id, updatedByName: user.name };
  }

  private async addRevision(page: SitePage, kind: RevisionKind, content: string, user: AdminAuthUser) {
    await this.prisma.sitePageRevision.create({
      data: { pageId: page.id, kind, title: page.title, content, authorId: user.id, authorName: user.name },
    });
    const stale = await this.prisma.sitePageRevision.findMany({
      where: { pageId: page.id },
      orderBy: { createdAt: 'desc' },
      skip: REVISIONS_KEPT,
      select: { id: true },
    });
    if (stale.length) await this.prisma.sitePageRevision.deleteMany({ where: { id: { in: stale.map((r) => r.id) } } });
  }

  /** Keyed off the admin JWT secret, with its own label so a preview token is never a session token. */
  private sign(body: string): string {
    return createHmac('sha256', `page-preview:${this.config.adminJwtSecret}`).update(body).digest('base64url');
  }

  /** The page id inside a valid, unexpired token; anything else is "not found". */
  private readPreviewToken(token: string): string {
    const [body, signature] = (token ?? '').split('.');
    const expected = body ? Buffer.from(this.sign(body)) : null;
    const given = Buffer.from(signature ?? '');
    if (!expected || given.length !== expected.length || !timingSafeEqual(given, expected)) throw new NotFoundException('Page not found');
    const [id, expires] = Buffer.from(body, 'base64url').toString().split('.');
    if (!id || !(Number(expires) > Date.now())) throw new NotFoundException('This preview link has expired');
    return id;
  }
}
