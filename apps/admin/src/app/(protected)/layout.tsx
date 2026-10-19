import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import AdminLayout from '@/components/AdminLayout';
import { FeedbackProvider } from '@/components/ui/Feedback';
import { API } from '@/lib/api-client';

// Public-site maintenance switch, for the reminder banner on every admin page.
async function maintenanceOn(): Promise<boolean> {
  try {
    const res = await fetch(`${API}/cms/settings/public`, { cache: 'no-store', signal: AbortSignal.timeout(1500) });
    if (!res.ok) return false;
    const raw = ((await res.json()) as { key: string; value: string }[]).find((r) => r.key === 'maintenanceMode')?.value;
    return raw === 'true' || raw === '"true"';
  } catch {
    return false;
  }
}

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  return (
    <FeedbackProvider>
      <AdminLayout user={session.user} maintenanceOn={await maintenanceOn()}>{children}</AdminLayout>
    </FeedbackProvider>
  );
}
