import { can } from '@/lib/permissions';
import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied } from '@/components/page';
import { apiListBranches, apiListRegionalOffices } from '@/features/branches/api';
import BranchesView from '@/features/branches/BranchesView';
import RegionalOfficesManager from '@/features/branches/RegionalOfficesManager';
import ViewSwitch from '@/components/ViewSwitch';
import { isRegionalOfficesQuery, paths, regionalOfficesPath, canOpen } from '@/lib/routes';

const VIEWS = [
  { href: paths.branches, label: 'Branches' },
  { href: regionalOfficesPath, label: 'Regional Offices' },
];

export default async function BranchesPage({ searchParams }: { searchParams?: { view?: string } }) {
  const { user } = await requireSession();
  if (!canOpen(user, paths.branches)) return <AccessDenied user={user} />;

  if (isRegionalOfficesQuery(searchParams)) {
    const { data: offices, error } = await load(apiListRegionalOffices);
    return (
      <div className="space-y-6">
        <PageHeader title="Regional Offices">
          Define offices and the states each one covers. Agents are automatically assigned to the
          office that covers their state when their due-diligence file is opened.
        </PageHeader>
        <ViewSwitch options={VIEWS} active={VIEWS[1].href} />
        {offices ? (
          <RegionalOfficesManager
            offices={offices}
            canManage={can(user, 'manageRegionalOffices')}
            canDelete={can(user, 'deleteRegionalOffices')}
          />
        ) : (
          <ErrorBox>{error}</ErrorBox>
        )}
      </div>
    );
  }

  const { data: branches, error } = await load(apiListBranches);
  return (
    <div className="space-y-6">
      <PageHeader title="Active Agents">
        Live and on-hold branches by branch code, with the principals and tellers assigned to each.
        Branches due for periodic review are flagged.
      </PageHeader>
      <ViewSwitch options={VIEWS} active={VIEWS[0].href} />
      {branches ? <BranchesView branches={branches} /> : <ErrorBox>{error}</ErrorBox>}
    </div>
  );
}
