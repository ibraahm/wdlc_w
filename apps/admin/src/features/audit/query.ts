import type { AuditLogQuery } from './types';

/** The audit screen's filters, as they appear in its form, its URL and its export. */
export const AUDIT_FILTER_KEYS = ['action', 'entity', 'actorType', 'from', 'to'] as const;

/** Dates are `YYYY-MM-DD` or ''. */
export type AuditFilters = Record<(typeof AUDIT_FILTER_KEYS)[number], string>;

export const NO_AUDIT_FILTERS = Object.fromEntries(AUDIT_FILTER_KEYS.map((key) => [key, ''])) as AuditFilters;

export function readAuditFilters(searchParams: Partial<Record<string, string>> = {}): AuditFilters {
  return Object.fromEntries(AUDIT_FILTER_KEYS.map((key) => [key, searchParams[key] ?? ''])) as AuditFilters;
}

/**
 * The backend query for a set of filters, used by the screen and by its CSV
 * export so both cover the same entries. The filter is in whole UTC days; the
 * backend compares instants, so `to` runs to the end of its day.
 */
export function auditLogQuery(filters: AuditFilters, window: { take: number; skip: number }): AuditLogQuery {
  return {
    action: filters.action,
    entity: filters.entity,
    actorType: filters.actorType,
    from: filters.from && `${filters.from}T00:00:00.000Z`,
    to: filters.to && `${filters.to}T23:59:59.999Z`,
    ...window,
  };
}
