import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { AppConfig } from '../config/app-config';
import { PageService } from './page.service';

// An in-memory stand-in for the two Prisma tables the service uses: enough of
// findUnique / findMany / create / update / delete for these rules.
type Row = Record<string, unknown> & { id: string };

function table() {
  const rows: Row[] = [];
  let seq = 0;
  const matches = (row: Row, where: Record<string, unknown> = {}) =>
    Object.entries(where).every(([key, want]) => {
      if (want && typeof want === 'object' && 'not' in want) return row[key] !== (want as { not: unknown }).not;
      if (want && typeof want === 'object' && 'in' in want) return (want as { in: unknown[] }).in.includes(row[key]);
      return row[key] === want;
    });
  // Like Prisma, every read hands back its own copy of the row.
  const copy = (row: Row | undefined) => (row ? { ...row } : null);
  return {
    rows,
    findUnique: async ({ where }: { where: Record<string, unknown> }) => copy(rows.find((r) => matches(r, where))),
    findFirst: async ({ where }: { where: Record<string, unknown> }) => copy(rows.find((r) => matches(r, where))),
    findMany: async ({ where, skip = 0 }: { where?: Record<string, unknown>; skip?: number } = {}) =>
      rows.filter((r) => matches(r, where)).sort((a, b) => Number(b.at) - Number(a.at)).slice(skip).map((r) => ({ ...r })),
    create: async ({ data }: { data: Record<string, unknown> }) => {
      const row: Row = {
        publishAt: null, publishedAt: null, seoTitle: null, seoDescription: null, noindex: false, content: null, draft: null, builtInKey: null,
        ...data, id: `id${++seq}`, at: seq, createdAt: new Date(), updatedAt: new Date(),
      };
      rows.push(row);
      return { ...row };
    },
    update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
      const row = rows.find((r) => r.id === where.id)!;
      Object.assign(row, data, { updatedAt: new Date() });
      return { ...row };
    },
    delete: async ({ where }: { where: { id: string } }) => { rows.splice(rows.findIndex((r) => r.id === where.id), 1); },
    deleteMany: async ({ where }: { where: Record<string, unknown> }) => {
      for (const row of rows.filter((r) => matches(r, where))) rows.splice(rows.indexOf(row), 1);
    },
  };
}

const user: AdminAuthUser = { id: 'admin1', email: 'ed@example.com', name: 'Ed Itor', role: 'EDITOR' };
const hero = (title: string) => ({ id: 'h', type: 'hero', title });

function setup() {
  const sitePage = table();
  const sitePageRevision = table();
  const audit = { log: jest.fn() };
  const config = new AppConfig({ ADMIN_JWT_SECRET: 'a-test-secret-that-is-long-enough' });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the fake covers only what the service calls
  const service = new PageService({ sitePage, sitePageRevision } as any, audit as any, config);
  return { service, sitePage, sitePageRevision, audit };
}

describe('PageService', () => {
  it('keeps a new page off the site until it is published', async () => {
    const { service } = setup();
    const page = await service.create({ title: 'Holiday hours', path: '/us/holiday-hours', blocks: [hero('Holiday hours')] }, user);
    expect(page).toMatchObject({ status: 'DRAFT', hasContent: false, hasDraft: true, updatedByName: 'Ed Itor' });
    expect((await service.index())[0]).toMatchObject({ path: '/us/holiday-hours', live: false });
    await expect(service.content('/us/holiday-hours')).rejects.toThrow(NotFoundException);

    await service.publish(page.id, {}, user);
    expect((await service.index())[0]).toMatchObject({ live: true, hasContent: true });
    expect(await service.content('/us/holiday-hours')).toEqual({ path: '/us/holiday-hours', title: 'Holiday hours', blocks: [hero('Holiday hours')] });
  });

  it('saves edits to a live page as a draft that visitors do not see', async () => {
    const { service, sitePageRevision } = setup();
    const page = await service.create({ title: 'A', path: '/us/a', blocks: [hero('Old')] }, user);
    await service.publish(page.id, {}, user);
    await service.update(page.id, { blocks: [hero('New')] }, user);
    expect((await service.content('/us/a')).blocks).toEqual([hero('Old')]);
    expect((await service.get(page.id)).draft).toEqual([hero('New')]);

    await service.publish(page.id, {}, user);
    expect((await service.content('/us/a')).blocks).toEqual([hero('New')]);
    expect((await service.get(page.id)).draft).toBeNull();
    expect(sitePageRevision.rows.map((r) => r.kind)).toEqual(['PUBLISH', 'DRAFT', 'PUBLISH']);
  });

  it('holds a scheduled page back until its time', async () => {
    const { service } = setup();
    const page = await service.create({ title: 'A', path: '/us/a', blocks: [hero('A')] }, user);
    await service.publish(page.id, { publishAt: new Date(Date.now() + 3_600_000).toISOString() }, user);
    expect((await service.index())[0].live).toBe(false);
    await expect(service.content('/us/a')).rejects.toThrow(NotFoundException);

    await service.publish(page.id, { publishAt: null }, user);
    expect((await service.index())[0].live).toBe(true);
  });

  it('refuses to publish an empty page, and cleans what it stores', async () => {
    const { service } = setup();
    const empty = await service.create({ title: 'Empty', path: '/us/empty' }, user);
    await expect(service.publish(empty.id, {}, user)).rejects.toThrow(/Add something/);

    const page = await service.create({ title: 'A', path: '/us/a', blocks: [{ id: 's', type: 'section', columns: [[{ id: 't', type: 'text', html: '<p>Hi<script>x()</script></p>' }]] }] }, user);
    expect(JSON.stringify(page.draft)).not.toContain('script');
  });

  it('gives each address to one page', async () => {
    const { service } = setup();
    const first = await service.create({ title: 'A', path: '/us/a' }, user);
    await expect(service.create({ title: 'B', path: '/us/a' }, user)).rejects.toThrow(ConflictException);
    const second = await service.create({ title: 'B', path: '/us/b' }, user);
    await expect(service.update(second.id, { path: '/us/a' }, user)).rejects.toThrow(ConflictException);
    await service.trash(first.id, user);
    await expect(service.create({ title: 'C', path: '/us/a' }, user)).rejects.toThrow(/in the trash/);
  });

  it('deletes only from the trash, and restores to a draft', async () => {
    const { service } = setup();
    const page = await service.create({ title: 'A', path: '/us/a', blocks: [hero('A')] }, user);
    await service.publish(page.id, {}, user);
    await expect(service.remove(page.id, user)).rejects.toThrow(/trash first/);
    await service.trash(page.id, user);
    expect(await service.index()).toEqual([]);
    expect(await service.restore(page.id, user)).toMatchObject({ status: 'DRAFT' });
    await service.trash(page.id, user);
    expect(await service.remove(page.id, user)).toEqual({ ok: true });
    await expect(service.get(page.id)).rejects.toThrow(NotFoundException);
  });

  describe('a page built into the website', () => {
    it('gets its row on first use, live and with no blocks of its own', async () => {
      const { service } = setup();
      const page = await service.ensureBuiltIn({ key: 'trust', path: '/us/trust', title: 'Trust & Safety' }, user);
      expect(page).toMatchObject({ builtInKey: 'trust', status: 'PUBLISHED', hasContent: false });
      expect((await service.ensureBuiltIn({ key: 'trust', path: '/us/trust', title: 'Trust & Safety' }, user)).id).toBe(page.id);
      expect((await service.index())[0]).toMatchObject({ live: true, hasContent: false });
    });

    it('is switched off and on, but never trashed, deleted or moved', async () => {
      const { service } = setup();
      const page = await service.ensureBuiltIn({ key: 'trust', path: '/us/trust', title: 'Trust & Safety' }, user);
      await service.unpublish(page.id, user);
      expect((await service.index())[0].live).toBe(false);
      await service.publish(page.id, {}, user);
      expect((await service.index())[0].live).toBe(true);
      await expect(service.trash(page.id, user)).rejects.toThrow(BadRequestException);
      await expect(service.remove(page.id, user)).rejects.toThrow(BadRequestException);
      await expect(service.update(page.id, { path: '/us/elsewhere' }, user)).rejects.toThrow(BadRequestException);
      await expect(service.publish(page.id, { publishAt: new Date(Date.now() + 60_000).toISOString() }, user)).rejects.toThrow(/scheduled/);
    });

    it('cannot be switched off when it is a home page', async () => {
      const { service } = setup();
      const home = await service.ensureBuiltIn({ key: 'home', path: '/us', title: 'Home' }, user);
      await expect(service.unpublish(home.id, user)).rejects.toThrow(/home page/);
    });

    it('goes back to its coded design on reset, keeping the old blocks as a revision', async () => {
      const { service } = setup();
      const page = await service.ensureBuiltIn({ key: 'trust', path: '/us/trust', title: 'Trust & Safety' }, user);
      await service.publish(page.id, { blocks: [hero('Redesigned')] }, user);
      expect((await service.index())[0].hasContent).toBe(true);

      expect(await service.reset(page.id, user)).toMatchObject({ hasContent: false, hasDraft: false, status: 'PUBLISHED' });
      const [latest] = await service.revisions(page.id);
      expect(latest.kind).toBe('RESET');
      expect((await service.revision(page.id, latest.id)).blocks).toEqual([hero('Redesigned')]);
    });
  });

  it('throws away a draft without touching what is live', async () => {
    const { service } = setup();
    const page = await service.create({ title: 'A', path: '/us/a', blocks: [hero('Live')] }, user);
    await expect(service.discardDraft(page.id, user)).rejects.toThrow(/only its draft/);
    await service.publish(page.id, {}, user);
    await service.update(page.id, { blocks: [hero('Draft')] }, user);
    expect(await service.discardDraft(page.id, user)).toMatchObject({ hasDraft: false, hasContent: true });
    expect((await service.content('/us/a')).blocks).toEqual([hero('Live')]);
  });

  it('keeps only the newest revisions', async () => {
    const { service, sitePageRevision } = setup();
    const page = await service.create({ title: 'A', path: '/us/a' }, user);
    for (let i = 0; i < 35; i++) await service.update(page.id, { blocks: [hero(`v${i}`)] }, user);
    expect(sitePageRevision.rows).toHaveLength(30);
    expect((await service.revisions(page.id)).length).toBe(30);
  });

  describe('preview links', () => {
    it('show the draft to whoever holds a token, and nothing to anyone else', async () => {
      const { service } = setup();
      const page = await service.create({ title: 'A', path: '/us/a', blocks: [hero('Draft')] }, user);
      const { token, expiresAt } = await service.previewToken(page.id);
      expect(expiresAt.getTime()).toBeGreaterThan(Date.now());
      expect(await service.preview(token)).toMatchObject({ path: '/us/a', blocks: [hero('Draft')] });

      for (const bad of ['', 'x', `${token}x`, token.replace(/^./, 'A'), token.split('.')[0]]) {
        await expect(service.preview(bad)).rejects.toThrow(NotFoundException);
      }
    });

    it('expire', async () => {
      const { service } = setup();
      const page = await service.create({ title: 'A', path: '/us/a', blocks: [hero('Draft')] }, user);
      const { token } = await service.previewToken(page.id);
      jest.useFakeTimers().setSystemTime(Date.now() + 61 * 60_000);
      await expect(service.preview(token)).rejects.toThrow(/expired/);
      jest.useRealTimers();
    });

    it('are not valid for another page', async () => {
      const { service } = setup();
      const a = await service.create({ title: 'A', path: '/us/a' }, user);
      const b = await service.create({ title: 'B', path: '/us/b' }, user);
      const [body, signature] = (await service.previewToken(a.id)).token.split('.');
      const forged = `${Buffer.from(Buffer.from(body, 'base64url').toString().replace(a.id, b.id)).toString('base64url')}.${signature}`;
      await expect(service.preview(forged)).rejects.toThrow(NotFoundException);
    });
  });
});
