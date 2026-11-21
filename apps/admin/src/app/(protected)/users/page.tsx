import { load, requireSession } from '@/lib/page';
import { Alert } from '@/components/ui/Alert';
import AccessDenied from '@/components/AccessDenied';
import { apiListUsers } from '@/features/users/api';
import UsersManager from '@/features/users/UsersManager';
import { canOpen, paths } from '@/lib/routes';

export default async function UsersPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.users)) return <AccessDenied user={user} />;

  const users = await load(apiListUsers);

  return (
    <UsersManager initialUsers={users.data ?? []} currentUserId={user.id} head={{ title: 'Users', description: 'Manage admin team members.' }}>
      <Alert tone="danger">{users.error}</Alert>
    </UsersManager>
  );
}
