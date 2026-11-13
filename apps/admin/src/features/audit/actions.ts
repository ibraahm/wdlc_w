'use server';

import { runActionWithResult } from '@/lib/action';
import { toCsv } from '@/lib/csv';
import { apiGetAuditLog } from './api';
import { auditActor } from './labels';
import { auditLogQuery, type AuditFilters } from './query';

const EXPORT_LIMIT = 500;

/** Resolves to the CSV text of the newest matching entries. */
export async function exportAuditCsvAction(filters: AuditFilters) {
  return runActionWithResult(async () => {
    const { items } = await apiGetAuditLog(auditLogQuery(filters, { take: EXPORT_LIMIT, skip: 0 }));
    return toCsv(
      ['Time', 'Actor', 'Actor type', 'Action', 'Entity', 'Entity ID', 'IP'],
      items.map((e) => [e.createdAt, auditActor(e), e.actorType, e.action, e.entity, e.entityId, e.ip]),
    );
  });
}
