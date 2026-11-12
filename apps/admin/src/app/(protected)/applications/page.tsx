import { can } from '@/lib/permissions';
import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied } from '@/components/page';
import { apiListApplications, apiListTellerApplications } from '@/features/applications/api';
import ApplicationsManager from '@/features/applications/ApplicationsManager';
import TellersManager from '@/features/applications/TellersManager';
import ViewSwitch from '@/components/ViewSwitch';
import { paths, readApplicationsQuery, tellerApplicationsPath, type ApplicationsQuery, canOpen } from '@/lib/routes';

const VIEWS = [
  { href: paths.applications, label: 'Agents' },
  { href: tellerApplicationsPath, label: 'Tellers' },
];

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams?: ApplicationsQuery;
}) {
  const { user } = await requireSession();
  if (!canOpen(user, paths.applications)) return <AccessDenied user={user} />;
  // The backend only serves teller applications to these roles, so the others get no switch.
  const showTellers = can(user, 'viewTellerApplications');
  const query = readApplicationsQuery(searchParams);
  const tellerView = showTellers && query.tellers;
  const switcher = showTellers ? <ViewSwitch options={VIEWS} active={VIEWS[tellerView ? 1 : 0].href} /> : null;

  if (tellerView) {
    const { data: items, error } = await load(apiListTellerApplications);
    return (
      <div className="space-y-6">
        <PageHeader title="Teller Applications">
          Staff applying to work at an existing location. Verify the branch code, complete the background check, then approve.
        </PageHeader>
        {switcher}
        {items ? <TellersManager items={items} canDecide={can(user, 'decideTellerApplications')} /> : <ErrorBox>{error}</ErrorBox>}
      </div>
    );
  }

  // The archived list is only fetched when the archived view is open - it can
  // grow without bound and would otherwise weigh down every visit.
  const viewArchived = query.archived;
  const { data, error } = await load(() =>
    Promise.all([apiListApplications(), viewArchived ? apiListApplications(true) : Promise.resolve([])]),
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Agent Applications">
        Review public Become an Agent submissions, confirm the owner and address details, and approve qualified leads into due diligence.
      </PageHeader>
      {switcher}
      {data ? (
        <ApplicationsManager
          applications={data[0]}
          archivedApplications={data[1]}
          canApprove={can(user, 'decideApplications')}
          canManage={can(user, 'editApplications')}
          canHardDelete={can(user, 'hardDeleteApplications')}
          initialExpandedId={query.expandedId}
          viewArchived={viewArchived}
        />
      ) : (
        <ErrorBox>{error}</ErrorBox>
      )}
    </div>
  );
}
