import { describe, expect, it } from 'vitest';
import { AUDIT_FILTER_KEYS, NO_AUDIT_FILTERS, auditLogQuery, readAuditFilters } from './query';

describe('readAuditFilters', () => {
  it('takes the filter keys from the URL and ignores everything else', () => {
    expect(readAuditFilters({ action: 'setting.set', from: '2026-01-05', page: '3', bogus: 'x' })).toEqual({
      ...NO_AUDIT_FILTERS,
      action: 'setting.set',
      from: '2026-01-05',
    });
  });

  it('reads a bare URL as no filters, one empty string per key', () => {
    expect(readAuditFilters(undefined)).toEqual(NO_AUDIT_FILTERS);
    expect(Object.keys(NO_AUDIT_FILTERS)).toEqual([...AUDIT_FILTER_KEYS]);
    expect(Object.values(NO_AUDIT_FILTERS).every((v) => v === '')).toBe(true);
  });
});

describe('auditLogQuery', () => {
  const filters = { action: 'login', entity: 'AdminUser', actorType: 'ADMIN', from: '2026-01-05', to: '2026-01-05' };

  it('covers a single selected day from its first to its last millisecond, in UTC', () => {
    const query = auditLogQuery(filters, { take: 50, skip: 0 });
    expect(query.from).toBe('2026-01-05T00:00:00.000Z');
    expect(query.to).toBe('2026-01-05T23:59:59.999Z');
    expect(Date.parse(query.to!) - Date.parse(query.from!)).toBe(24 * 3_600_000 - 1);
  });

  it('passes the other filters and the window through', () => {
    expect(auditLogQuery(filters, { take: 50, skip: 100 })).toMatchObject({
      action: 'login', entity: 'AdminUser', actorType: 'ADMIN', take: 50, skip: 100,
    });
  });

  it('leaves an unset date out rather than sending a bare time suffix', () => {
    const query = auditLogQuery(NO_AUDIT_FILTERS, { take: 50, skip: 0 });
    expect(query.from).toBe('');
    expect(query.to).toBe('');
  });

  it('asks the page and the export for the same entries, differing only in the window', () => {
    const { take: _t, skip: _s, ...page } = auditLogQuery(filters, { take: 50, skip: 150 });
    const { take: _T, skip: _S, ...exported } = auditLogQuery(filters, { take: 500, skip: 0 });
    expect(exported).toEqual(page);
  });
});
