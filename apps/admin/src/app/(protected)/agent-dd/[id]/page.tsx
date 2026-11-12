import { notFound } from 'next/navigation';
import { can } from '@/lib/permissions';
import { load, requireSession } from '@/lib/page';
import { apiGetDDFile } from '@/features/dd/api';
import DDFileDetail from '@/features/dd/DDFileDetail';

export default async function DDFileDetailPage({ params }: { params: { id: string } }) {
  const { user } = await requireSession();
  const { data: file } = await load(() => apiGetDDFile(params.id));
  if (!file) notFound();

  return (
    <DDFileDetail
      initialFile={file}
      canManageLifecycle={can(user, 'manageDDLifecycle')}
      canAssessRisk={can(user, 'assessRisk')}
      currentUser={user.name}
    />
  );
}
