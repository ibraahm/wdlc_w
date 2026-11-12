import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader } from '@/components/page';
import { apiListNav } from '@/features/navigation/api';
import NavigationManager from '@/features/navigation/NavigationManager';

export default async function NavigationPage() {
  await requireSession();
  const { data, error } = await load(apiListNav);

  return (
    <div className="space-y-6">
      <PageHeader title="Navigation &amp; Menus">
        Edit the public site&apos;s header menu, utility bar, and footer links. Changes are live within a minute.
      </PageHeader>
      {data ? <NavigationManager items={data} /> : <ErrorBox>{error}</ErrorBox>}
    </div>
  );
}
