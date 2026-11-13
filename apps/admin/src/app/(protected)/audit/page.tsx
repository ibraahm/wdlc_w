import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied } from '@/components/page';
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

  return (
    <div className="space-y-6">
      <PageHeader title="Audit Log">
        A complete, tamper-evident record of every change across the platform — who did what, when,
        and the before/after. Filter, page, and export for examiners.
      </PageHeader>
      {data ? (
        <AuditLogViewer items={data.items} total={data.total} page={page} pageSize={PAGE_SIZE} filters={filters} />
      ) : (
        <ErrorBox>{error}</ErrorBox>
      )}
    </div>
  );
}
