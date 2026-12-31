import { describe, expect, it } from 'vitest';
import type { AdminPage } from '@wdlc/shared/pages/api';
import { BUILT_IN_PAGES } from '@wdlc/shared/pages/built-in';
import { builtInRowKey, copySlug, inTab, pageRows, tabCounts } from './rows';

const now = Date.parse('2027-01-01T00:00:00Z');
const page = (over: Partial<AdminPage> & { id: string; path: string }): AdminPage => ({
  builtInKey: null, title: 'A page', status: 'PUBLISHED', publishAt: null, publishedAt: null, seoTitle: null, seoDescription: null,
  noindex: false, hasContent: true, hasDraft: false, updatedAt: '2026-12-01T00:00:00Z', createdAt: '2026-12-01T00:00:00Z', updatedByName: 'Ada', ...over,
});

describe('pageRows', () => {
  it('lists every built-in page as live and as shipped when the console has changed nothing', () => {
    const rows = pageRows([], now);
    expect(rows).toHaveLength(BUILT_IN_PAGES.length);
    expect(rows.every((r) => r.state === 'live' && r.id === null && !r.redesigned && r.updatedAt === null)).toBe(true);
    expect(rows.map((r) => r.rowKey)).toContain(builtInRowKey('trust'));
  });

  it('lays the console’s row over its built-in page, keeping the name and address from the site', () => {
    const rows = pageRows([page({ id: 'p1', path: '/us/old-trust', builtInKey: 'trust', title: 'Renamed', status: 'DRAFT', hasContent: true, hasDraft: true, seoTitle: 'Safe?' })], now);
    const trust = rows.find((r) => r.builtIn?.key === 'trust')!;
    expect(trust).toMatchObject({ id: 'p1', name: 'Trust & Safety', path: '/us/trust', state: 'off', redesigned: true, hasDraft: true, seoTitle: 'Safe?' });
    expect(rows).toHaveLength(BUILT_IN_PAGES.length);
  });

  it('adds the pages made in the console, sorted with their site', () => {
    const rows = pageRows([
      page({ id: 'c1', path: '/us/holiday-hours', title: 'Holiday hours' }),
      page({ id: 'c2', path: '/company/careers', title: 'Careers', status: 'DRAFT', hasContent: false }),
      page({ id: 'c3', path: '/us/soon', title: 'Soon', publishAt: '2027-02-01T00:00:00Z' }),
      page({ id: 'c4', path: '/us/gone', title: 'Gone', status: 'TRASH' }),
    ], now);
    const made = rows.filter((r) => !r.builtIn);
    expect(made.map((r) => [r.name, r.site, r.state])).toEqual([
      ['Gone', 'us', 'trash'], ['Holiday hours', 'us', 'live'], ['Soon', 'us', 'scheduled'], ['Careers', 'company', 'draft'],
    ]);
    const sites = rows.map((r) => r.site);
    expect(sites.lastIndexOf('us')).toBeLessThan(sites.indexOf('company'));
  });

  it('leaves out a row for a built-in page the website no longer has', () => {
    expect(pageRows([page({ id: 'x', path: '/us/partners', builtInKey: 'partners' })], now)).toHaveLength(BUILT_IN_PAGES.length);
  });

  it('counts each tab, with All leaving the trash out', () => {
    const rows = pageRows([page({ id: 'c1', path: '/us/a' }), page({ id: 'c2', path: '/us/b', status: 'TRASH' }), page({ id: 'c3', path: '/us/c', status: 'DRAFT' })], now);
    const counts = tabCounts(rows);
    expect(counts).toMatchObject({ all: BUILT_IN_PAGES.length + 2, live: BUILT_IN_PAGES.length + 1, draft: 1, trash: 1, off: 0, scheduled: 0 });
    expect(rows.filter((r) => inTab(r, 'trash')).map((r) => r.path)).toEqual(['/us/b']);
  });
});

describe('copySlug', () => {
  it('finds the first free -copy address, from the last part of the original', () => {
    const taken = new Set(['holiday-hours-copy', 'holiday-hours-copy-2']);
    expect(copySlug('holiday-hours', (s) => taken.has(s))).toBe('holiday-hours-copy-3');
    expect(copySlug('agents/training', () => false)).toBe('training-copy');
    expect(copySlug('', () => false)).toBe('page-copy');
  });
});
