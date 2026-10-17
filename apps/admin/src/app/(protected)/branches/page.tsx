import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { apiListBranches, apiListRegionalOffices, type AgentBranch, type RegionalOffice } from '@/lib/api';
import BranchesView from '@/components/BranchesView';
import RegionalOfficesManager from '@/components/RegionalOfficesManager';
import ViewSwitch from '@/components/ViewSwitch';

const VIEWS = [
  { href: '/branches', label: 'Branches' },
  { href: '/branches?view=offices', label: 'Regional Offices' },
];

export const dynamic = 'force-dynamic';

export default async function BranchesPage({ searchParams }: { searchParams?: { view?: string } }) {
  const session = await getSession();
  if (!session) redirect('/login');

  if (searchParams?.view === 'offices') {
    const canManage = ['SUPER_ADMIN', 'COMPLIANCE_OFFICER'].includes(session.user.role);
    let offices: RegionalOffice[] = [];
    let officeError = '';
    try {
      offices = await apiListRegionalOffices(session.accessToken);
    } catch (err) {
      officeError = err instanceof Error ? err.message : 'Failed to load regional offices';
    }
    return (
      <div className="space-y-6">
        <div>
          <h1 className="admin-page-title">Regional Offices</h1>
          <p className="admin-page-sub">
            Define offices and the states each one covers. Agents are automatically assigned to the
            office that covers their state when their due-diligence file is opened.
          </p>
        </div>
        <ViewSwitch options={VIEWS} active={VIEWS[1].href} />
        {officeError ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{officeError}</div>
        ) : (
          <RegionalOfficesManager offices={offices} canManage={canManage} />
        )}
      </div>
    );
  }

  let branches: AgentBranch[] = [];
  let error = '';
  try {
    branches = await apiListBranches(session.accessToken);
  } catch (err) {
    error = err instanceof Error ? err.message : 'Failed to load active agents';
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="admin-page-title">Active Agents</h1>
        <p className="admin-page-sub">
          Live and on-hold branches by branch code, with the principals and tellers assigned to each.
          Branches due for periodic review are flagged.
        </p>
      </div>
      <ViewSwitch options={VIEWS} active={VIEWS[0].href} />
      {error ? (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      ) : (
        <BranchesView branches={branches} />
      )}
    </div>
  );
}
