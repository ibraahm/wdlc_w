import { redirect } from 'next/navigation';
import { can } from '@/lib/permissions';
import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader } from '@/components/page';
import { apiGetAuditLog } from '@/features/audit/api';
import type { AuditFilters } from '@/features/audit/types';
import AuditLogViewer from '@/features/audit/AuditLogViewer';
import { paths } from '@/lib/routes';

const PAGE_SIZE = 50;

export default async function AuditPage({ searchParams }: { searchParams?: Record<string, string | undefined> }) {
  const { user } = await requireSession();
  if (!can(user, 'viewAuditLog')) redirect(paths.dashboard);

  const filters: AuditFilters = {
    action: searchParams?.action ?? '',
    entity: searchParams?.entity ?? '',
    actorType: searchParams?.actorType ?? '',
    from: searchParams?.from ?? '',
    to: searchParams?.to ?? '',
  };
  const page = Math.max(0, parseInt(searchParams?.page ?? '0', 10) || 0);

  const { data, error } = await load(() =>
    apiGetAuditLog({
      action: filters.action,
      entity: filters.entity,
      actorType: filters.actorType,
      // The filter is in whole days; the backend compares instants.
      from: filters.from && `${filters.from}T00:00:00.000Z`,
      to: filters.to && `${filters.to}T23:59:59.999Z`,
      take: PAGE_SIZE,
      skip: page * PAGE_SIZE,
    }),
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
