import { load, requireSession } from '@/lib/page';
import { PageHeader } from '@/components/page';
import { Alert } from '@/components/ui/Alert';
import AccessDenied from '@/components/AccessDenied';
import { apiGetAuditLog } from '@/features/audit/api';
import { auditLogQuery, readAuditFilters } from '@/features/audit/query';
import AuditLogViewer from '@/features/audit/AuditLogViewer';
import { paths, canOpen } from '@/lib/routes';

const PAGE_SIZE = 50;

export default async function AuditPage({ searchParams }: { searchParams?: Record<string, string | undefined> }) {
  const { user } = await requireSession();
  if (!canOpen(user, paths.audit)) return <AccessDenied user={user} />;

  const filters = readAuditFilters(searchParams);
  const page = Math.max(0, parseInt(searchParams?.page ?? '0', 10) || 0);

  const { data, error } = await load(() =>
    apiGetAuditLog(auditLogQuery(filters, { take: PAGE_SIZE, skip: page * PAGE_SIZE })),
  );

  return data ? (
    <AuditLogViewer items={data.items} total={data.total} page={page} pageSize={PAGE_SIZE} filters={filters} head={HEAD} />
  ) : (
    <div className="space-y-6">
      <PageHeader {...HEAD} />
      <Alert tone="danger">{error}</Alert>
    </div>
  );
}

const HEAD = {
  title: 'Audit Log',
  description:
    'A complete, tamper-evident record of every change across the platform — who did what, when, and the before/after. Filter, page, and export for examiners.',
};
