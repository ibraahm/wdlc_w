'use client';

import { useState } from 'react';
import { useAction } from '@/lib/use-action';
import type { AdminUser } from '@/lib/session';
import type { RegionalOffice } from '@/features/branches/types';
import { inviteUserAction, setUserActiveAction, resetUserMfaAction } from '@/features/users/actions';
import { ADMIN_ROLES, roleLabel } from '@/lib/permissions';
import { Badge, Button, Table, inputCls } from '@/components/ui-admin';
import { useConfirm } from '@/components/ui/Feedback';

interface UserRowProps {
  user: AdminUser;
  isSelf: boolean;
}

function UserRow({ user, isSelf }: UserRowProps) {
  const { run, pending: isPending, error } = useAction();
  const confirmDialog = useConfirm();

  function handleToggle() {
    run(() => setUserActiveAction(user.id, !user.active));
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
    <tr className="hover:bg-gray-50 transition-colors">
      <td className="px-6 py-4">
        <div className="text-sm font-medium text-gray-900">
          {user.name}
          {isSelf && <span className="ml-2 text-xs font-normal text-gray-500">(you)</span>}
        </div>
        <div className="text-xs text-gray-500">{user.email}</div>
      </td>
      <td className="px-6 py-4">
        <Badge tone="navy">{roleLabel(user.role)}</Badge>
      </td>
      <td className="px-6 py-4">
        <Badge tone={active ? 'success' : 'neutral'}>{active ? 'Active' : 'Inactive'}</Badge>
      </td>
      <td className="px-6 py-4 text-right">
        {/* The server refuses both actions on your own account, so don't offer them. */}
        {!isSelf && (
          <div className="flex items-center justify-end gap-2">
            {error && <span role="alert" className="text-red-600 text-xs mr-1">{error}</span>}
            <Button variant="ghost" size="sm" onClick={handleResetMfa} disabled={isPending}>
              Reset 2FA
            </Button>
            <Button variant={active ? 'danger' : 'secondary'} size="sm" onClick={handleToggle} disabled={isPending}>
              {isPending ? 'Updating…' : active ? 'Deactivate' : 'Activate'}
            </Button>
          </div>
        )}
      </td>
    </tr>
  );
}

interface UsersManagerProps {
  initialUsers: AdminUser[];
  currentUserId: string;
  offices?: RegionalOffice[];
}

export default function UsersManager({ initialUsers: users, currentUserId, offices = [] }: UsersManagerProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [newRole, setNewRole] = useState('EDITOR');
  const { run, pending: isPending, error: addError } = useAction();

  // Invite-only: the backend emails a link where the user sets their own
  // password (they can also sign in with Google); no admin ever sets one.
  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const form = e.currentTarget;
    run(() => inviteUserAction(fd), {
      onDone: () => { setShowAdd(false); form.reset(); setNewRole('EDITOR'); },
    });
  }

  return (
    <div className="space-y-6">
      {/* Users table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="font-semibold text-gray-900 text-sm">
            Admin users ({users.length})
          </h2>
          <Button variant={showAdd ? 'secondary' : 'primary'} size="sm" onClick={() => setShowAdd((v) => !v)}>
            {showAdd ? 'Cancel' : 'Invite user'}
          </Button>
        </div>

        {users.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-gray-400">No users found.</div>
        ) : (
          <Table columns={[{ label: 'User' }, { label: 'Role' }, { label: 'Status' }, { label: 'Actions', align: 'right' }]}>
            {users.map((user) => (
              <UserRow key={user.id} user={user} isSelf={user.id === currentUserId} />
            ))}
          </Table>
        )}
      </div>

      {/* Add user form */}
      {showAdd && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 text-sm mb-4">Add new admin user</h2>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="user-name" className="block text-xs font-medium text-gray-700 mb-1">Name *</label>
                <input
                  id="user-name"
                  name="name"
                  required
                  placeholder="Full name"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="user-email" className="block text-xs font-medium text-gray-700 mb-1">
                  Email *
                </label>
                <input
                  id="user-email"
                  name="email"
                  type="email"
                  required
                  placeholder="name@worlddirectlink.com"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="user-role" className="block text-xs font-medium text-gray-700 mb-1">Role</label>
                <select
                  id="user-role"
                  name="role"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className={inputCls}
                >
                  {ADMIN_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {roleLabel(r)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {newRole === 'AUDITOR' && (
              <div>
                <label htmlFor="user-expires" className="block text-xs font-medium text-gray-700 mb-1">Access expires</label>
                <input
                  id="user-expires"
                  name="accessExpiresAt"
                  type="date"
                  className={inputCls}
                />
                <p className="text-xs text-gray-500 mt-1">Read-only access to training compliance, reports and evidence. Leave blank for no expiry; after this date the account can no longer sign in.</p>
              </div>
            )}

            {newRole === 'REGIONAL_OFFICER' && (
              <div>
                <label htmlFor="user-office" className="block text-xs font-medium text-gray-700 mb-1">Regional office *</label>
                <select
                  id="user-office"
                  name="regionalOfficeId"
                  required
                  className={inputCls}
                >
                  <option value="">Select an office…</option>
                  {offices.map((o) => (
                    <option key={o.id} value={o.id}>{o.code} - {o.name} ({o.states || 'no states'})</option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">The officer will only see agents, applications, and training in this office&apos;s states.</p>
              </div>
            )}

            <p className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-2 text-xs text-blue-800">
              We&apos;ll email this person a secure link to set their own password. They can also sign in with Google using this email - no password is set by you.
            </p>

            {addError && (
              <div role="alert" className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                {addError}
              </div>
            )}

            <div className="flex gap-3">
              <Button type="submit" disabled={isPending}>
                {isPending ? 'Sending…' : 'Send invitation'}
              </Button>
              <Button variant="secondary" onClick={() => setShowAdd(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
