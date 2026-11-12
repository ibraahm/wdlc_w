import { notFound } from 'next/navigation';
import { can } from '@/lib/permissions';
import { load, requireSession } from '@/lib/page';
import { apiGetDDFile } from '@/features/dd/api';
import DDFileDetail from '@/features/dd/DDFileDetail';
import { canOpen, paths } from '@/lib/routes';
import { AccessDenied } from '@/components/page';

export default async function DDFileDetailPage({ params }: { params: { id: string } }) {
  const { user } = await requireSession();
  if (!canOpen(user, paths.dd)) return <AccessDenied user={user} />;
  const { data: file } = await load(() => apiGetDDFile(params.id));
  if (!file) notFound();

  return (
    <DDFileDetail
      initialFile={file}
      canEdit={can(user, 'editDDFiles')}
      canManageLifecycle={can(user, 'manageDDLifecycle')}
      canAssessRisk={can(user, 'assessRisk')}
      canManageLocations={can(user, 'manageLocations')}
      currentUser={user.name}
    />
  );
}
