import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { apiListApplications, apiGetDocuSignConfig, apiListTellerApplications, type AgentApplication, type TellerApplication } from '@/lib/api';
import ApplicationsManager from '@/components/ApplicationsManager';
import TellersManager from '@/components/TellersManager';
import ViewSwitch from '@/components/ViewSwitch';

export const dynamic = 'force-dynamic';

const VIEWS = [
  { href: '/applications', label: 'Agents' },
  { href: '/applications?type=teller', label: 'Tellers' },
];
// Teller applications are limited to these roles by the API.
const TELLER_ROLES = ['SUPER_ADMIN', 'COMPLIANCE_OFFICER', 'MANAGER'];

export default async function ApplicationsPage({
  searchParams,
}: {
  searchParams?: { application?: string; view?: string; type?: string };
}) {
  const session = await getSession();
  if (!session) redirect('/login');
  const showSwitch = TELLER_ROLES.includes(session.user.role);
  const switcher = showSwitch ? <ViewSwitch options={VIEWS} active={searchParams?.type === 'teller' ? VIEWS[1].href : VIEWS[0].href} /> : null;

  if (searchParams?.type === 'teller' && showSwitch) {
    let items: TellerApplication[] = [];
    let tellerError = '';
    try {
      items = await apiListTellerApplications(session.accessToken);
    } catch (err) {
      tellerError = err instanceof Error ? err.message : 'Failed to load teller applications';
    }
    return (
      <div className="space-y-6">
        <div>
          <h1 className="admin-page-title">Teller Applications</h1>
          <p className="admin-page-sub">
            Staff applying to work at an existing location. Verify the branch code, complete the background check, then approve.
          </p>
        </div>
        {switcher}
        {tellerError ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{tellerError}</div>
        ) : (
          <TellersManager items={items} />
        )}
      </div>
    );
  }

  // The archived list is only fetched when the archived view is open - it can
  // grow without bound and would otherwise weigh down every visit.
  const viewArchived = searchParams?.view === 'archived';

  let applications: AgentApplication[] = [];
  let archivedApplications: AgentApplication[] = [];
  let error = '';

  try {
    [applications, archivedApplications] = await Promise.all([
      apiListApplications(session.accessToken),
      viewArchived ? apiListApplications(session.accessToken, true) : Promise.resolve([]),
    ]);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Failed to load applications';
  }

  const role = session.user.role;
  const canApprove = ['SUPER_ADMIN', 'COMPLIANCE_OFFICER'].includes(role);
  const canManage = ['SUPER_ADMIN', 'COMPLIANCE_OFFICER', 'MANAGER'].includes(role);
  const canHardDelete = role === 'SUPER_ADMIN';

  let docuSignAvailable = false;
  try {
    docuSignAvailable = (await apiGetDocuSignConfig(session.accessToken)).available;
  } catch {
    docuSignAvailable = false;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="admin-page-title">Agent Applications</h1>
        <p className="admin-section-subtitle">
          Review public Become an Agent submissions, confirm the owner and address details, and approve qualified leads into due diligence.
        </p>
      </div>
      {switcher}

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : (
        <ApplicationsManager
          applications={applications}
          archivedApplications={archivedApplications}
          canApprove={canApprove}
          canManage={canManage}
          canHardDelete={canHardDelete}
          docuSignAvailable={docuSignAvailable}
          initialExpandedId={searchParams?.application}
          viewArchived={viewArchived}
        />
      )}
    </div>
  );
}
