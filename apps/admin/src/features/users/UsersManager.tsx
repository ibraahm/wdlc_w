'use client';

import { useState } from 'react';
import { useAction } from '@/lib/use-action';
import type { UserRow as User } from '@/features/users/types';
import { inviteUserAction, setUserActiveAction, setUserRoleAction, resetUserMfaAction } from '@/features/users/actions';
import { ADMIN_ROLES, roleLabel, type AdminRole } from '@/lib/permissions';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Input';
import { ErrorText } from '@/components/ui/ErrorText';
import { Badge } from '@/components/ui/Status';
import { Table } from '@/components/ui/Table';
import { useConfirm } from '@/components/ui/use-feedback';
import { PageHeader, type PageHead } from '@/components/page';
import { Alert } from '@/components/ui/Alert';

interface UserRowProps {
  user: User;
  isSelf: boolean;
}

function RoleOptions() {
  return ADMIN_ROLES.map((r) => (
    <option key={r} value={r}>
      {roleLabel(r)}
    </option>
  ));
}

function UserRow({ user, isSelf }: UserRowProps) {
  const { run, pending: isPending, error, setError } = useAction();
  const confirmDialog = useConfirm();

  // Shows the picked role while it saves; the refreshed row then carries it.
  const [pickedRole, setPickedRole] = useState<AdminRole | null>(null);
  const role = pickedRole ?? user.role;

  function handleToggle() {
    run(() => setUserActiveAction(user.id, !user.active));
  }

  function handleRole(next: AdminRole) {
    setPickedRole(next);
    run(() => setUserRoleAction(user.id, next), {
      onDone: () => setPickedRole(null),
      onError: (message) => { setPickedRole(null); setError(message); },
    });
  }

  async function handleResetMfa() {
    const ok = await confirmDialog({
      title: 'Reset two-factor',
      message: `Reset two-factor for ${user.email}? They'll be signed out everywhere and must set up a new authenticator at their next sign-in.`,
      confirmLabel: 'Reset 2FA',
      danger: true,
    });
    if (!ok) return;
    run(() => resetUserMfaAction(user.id), { refresh: false });
  }

  const active = user.active !== false;

  return (
    <tr>
      <td>
        <div className="cell-title">
          {user.name}
          {isSelf && <span className="cell-sub ml-2">(you)</span>}
        </div>
        <div className="cell-sub">{user.email}</div>
      </td>
      <td>
        {/* The server refuses a role change on your own account. */}
        {isSelf ? (
          <Badge tone="info">{role ? roleLabel(role) : roleLabel(user.storedRole)}</Badge>
        ) : (
          <Select
            aria-label={`Role for ${user.name}`}
            value={role ?? ''}
            disabled={isPending}
            onChange={(e) => handleRole(e.target.value as AdminRole)}
            className="w-44"
          >
            {!role && <option value="" disabled>Choose a role…</option>}
            <RoleOptions />
          </Select>
        )}
        {!role ? (
          <div className="mt-1.5">
            <Badge tone="warning">Retired role — no access</Badge>
          </div>
        ) : (
          user.storedRole !== role && <div className="cell-sub">Stored as {roleLabel(user.storedRole)}</div>
        )}
      </td>
      <td>
        <Badge tone={active ? 'success' : 'neutral'}>{active ? 'Active' : 'Inactive'}</Badge>
      </td>
      <td className="text-right whitespace-nowrap">
        {/* The server refuses both actions on your own account, so don't offer them. */}
        {!isSelf && (
          <div className="row-actions">
            <ErrorText className="mr-1">{error}</ErrorText>
            <Button variant="quiet" size="sm" onClick={handleResetMfa} disabled={isPending}>
              Reset 2FA
            </Button>
            <Button variant="secondary" size="sm" destructive={active} onClick={handleToggle} disabled={isPending}>
              {isPending ? 'Updating…' : active ? 'Deactivate' : 'Activate'}
            </Button>
          </div>
        )}
      </td>
    </tr>
  );
}

interface UsersManagerProps {
  initialUsers: User[];
  currentUserId: string;
  head: PageHead;
  /** Shown under the page header (the list's load error). */
  children?: React.ReactNode;
}

export default function UsersManager({ initialUsers: users, currentUserId, head, children }: UsersManagerProps) {
  const [showAdd, setShowAdd] = useState(false);
  const { run, pending: isPending, error: addError } = useAction();

  // Invite-only: the backend emails a link where the user sets their own
  // password; no admin ever sets one.
  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const form = e.currentTarget;
    run(() => inviteUserAction(fd), {
      onDone: () => { setShowAdd(false); form.reset(); },
    });
  }

  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader
        {...head}
        actions={
          <Button variant={showAdd ? 'secondary' : 'primary'} onClick={() => setShowAdd((v) => !v)}>
            {showAdd ? 'Cancel' : 'Invite user'}
          </Button>
        }
      />
      {children}

      {showAdd && (
        <Card title="Add new admin user" description="We'll email this person a secure link to set their own password - no password is set by you.">
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Field id="user-name" name="name" label="Name *" required placeholder="Full name" />
              <Field id="user-email" name="email" type="email" label="Email *" required placeholder="name@worlddirectlink.com" />
              <Field as="select" id="user-role" name="role" label="Role" defaultValue="EDITOR">
                <RoleOptions />
              </Field>
              <Field id="user-expires" name="accessExpiresAt" type="date" label="Access expires" help="Optional. After this date the account can no longer sign in." />
            </div>

            <Alert tone="danger">{addError}</Alert>

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={isPending}>
                {isPending ? 'Sending…' : 'Send invitation'}
              </Button>
              <Button variant="secondary" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card title={`Admin users (${users.length})`} flush>
        {users.length === 0 ? (
          <p className="empty-note">No users found.</p>
        ) : (
          <Table stack caption="Admin users" className="sm:min-w-[680px]" columns={[{ label: 'User' }, { label: 'Role' }, { label: 'Status' }, { label: 'Actions', className: 'text-right' }]}>
            {users.map((user) => (
              <UserRow key={user.id} user={user} isSelf={user.id === currentUserId} />
            ))}
          </Table>
        )}
      </Card>
    </div>
  );
}
