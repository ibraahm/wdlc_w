import AdminLayout from '@/components/AdminLayout';
import { FeedbackProvider } from '@/components/ui/Feedback';
import { requireSession } from '@/lib/page';
import { apiGetPublicSettings } from '@/features/settings/api';
import { settingFlag } from '@/features/settings/codec';
import { MAINTENANCE_KEYS } from '@wdlc/shared/public-site/settings';

/** Public-site maintenance switch, for the reminder banner on every admin page. */
async function maintenanceOn(): Promise<boolean> {
  try {
    return settingFlag(await apiGetPublicSettings(), MAINTENANCE_KEYS.on, false);
  } catch {
    return false;
  }
}

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireSession();

  return (
    <FeedbackProvider>
      <AdminLayout user={user} maintenanceOn={await maintenanceOn()}>{children}</AdminLayout>
    </FeedbackProvider>
  );
}
