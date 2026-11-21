import AdminLayout from '@/components/AdminLayout';
import { FeedbackProvider } from '@/components/ui/Feedback';
import { requireSession } from '@/lib/page';

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireSession();

  return (
    <FeedbackProvider>
      <AdminLayout user={user}>{children}</AdminLayout>
    </FeedbackProvider>
  );
}
