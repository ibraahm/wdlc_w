import { can } from '@/lib/permissions';
import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied } from '@/components/page';
import { apiListNav } from '@/features/navigation/api';
import NavigationManager from '@/features/navigation/NavigationManager';
import { canOpen, paths } from '@/lib/routes';

export default async function NavigationPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.navigation)) return <AccessDenied user={user} />;
  const { data, error } = await load(apiListNav);

  return (
    <div className="space-y-6">
      <PageHeader title="Navigation &amp; Menus">
        Edit the public site&apos;s header menu, utility bar, and footer links. Changes are live within a minute.
      </PageHeader>
      {data ? <NavigationManager items={data} canEdit={can(user, 'editNavigation')} canDelete={can(user, 'deleteNavigation')} /> : <ErrorBox>{error}</ErrorBox>}
    </div>
  );
}
