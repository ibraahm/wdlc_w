import { load, requireSession } from '@/lib/page';
import { PageHeader } from '@/components/page';
import { Alert } from '@/components/ui/Alert';
import AccessDenied from '@/components/AccessDenied';
import { apiListNav } from '@/features/navigation/api';
import NavigationManager from '@/features/navigation/NavigationManager';
import { canOpen, paths } from '@/lib/routes';

export default async function NavigationPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.navigation)) return <AccessDenied user={user} />;
  const { data, error } = await load(apiListNav);

  return (
    <div className="space-y-6">
      <PageHeader title="Navigation &amp; Menus" description="Edit the public site's header menu, utility bar, and footer links. Changes are live within a minute." />
      {data ? <NavigationManager items={data} /> : <Alert tone="danger">{error}</Alert>}
    </div>
  );
}
