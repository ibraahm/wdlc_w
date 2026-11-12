import { backend, query } from '@/lib/backend';
import type { AuditLogEntry, AuditLogQuery } from './types';

export const apiGetAuditLog = (params: AuditLogQuery = {}) =>
  backend.get<{ items: AuditLogEntry[]; total: number }>(`/admin/audit${query(params)}`);
