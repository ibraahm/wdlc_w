export type AuditLogEntry = {
  id: string;
  action: string;
  actorType?: string | null;
  entity?: string | null;
  entityId?: string | null;
  ip?: string | null;
  before?: unknown;
  after?: unknown;
  createdAt: string;
  admin?: { email: string; name: string } | null;
  agent?: { email: string; firstName: string; lastName: string } | null;
};

export type AuditLogQuery = {
  entity?: string;
  action?: string;
  actorType?: string;
  from?: string;
  to?: string;
  take?: number;
  skip?: number;
};

/** The audit screen's filter form; dates are `YYYY-MM-DD` or ''. */
export type AuditFilters = { action: string; entity: string; actorType: string; from: string; to: string };
