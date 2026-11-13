import { load, requireSession } from '@/lib/page';
import { AccessDenied, ErrorBox, PageHeader } from '@/components/page';
import { apiListUsers } from '@/features/users/api';
import { apiListRegionalOffices } from '@/features/branches/api';
import UsersManager from '@/features/users/UsersManager';
import { canOpen, paths } from '@/lib/routes';

export default async function UsersPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.users)) return <AccessDenied user={user} />;

  // The office list only feeds the invite form's picker; the page works without it.
  const [users, offices] = await Promise.all([load(apiListUsers), load(apiListRegionalOffices)]);

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader title="Users">Manage admin team members.</PageHeader>
      <ErrorBox>{users.error}</ErrorBox>
      <UsersManager initialUsers={users.data ?? []} currentUserId={user.id} offices={offices.data ?? []} />
    </div>
  );
}
