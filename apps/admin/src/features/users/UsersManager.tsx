'use client';

import { useState, useTransition } from 'react';
import type { AdminUser } from '@/lib/session';
import type { RegionalOffice } from '@/features/branches/types';
import { inviteUserAction, setUserActiveAction, resetUserMfaAction } from '@/features/users/actions';
import { ADMIN_ROLES, roleLabel } from '@/lib/permissions';
import { Badge, Button, Table } from '@/components/ui-admin';
import { useConfirm } from '@/components/ui/Feedback';

interface UserRowProps {
  user: AdminUser;
  isSelf: boolean;
  onToggle: (id: string, active: boolean) => void;
}

function UserRow({ user, isSelf, onToggle }: UserRowProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const confirmDialog = useConfirm();

  function handleToggle() {
    const newActive = !user.active;
    startTransition(async () => {
      const result = await setUserActiveAction(user.id, newActive);
      if (result.ok) {
        onToggle(user.id, newActive);
      } else {
        setError(result.error ?? 'Update failed');
      }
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
    setError('');
    startTransition(async () => {
      const result = await resetUserMfaAction(user.id);
      if (!result.ok) setError(result.error ?? 'Reset failed');
    });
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

export default function UsersManager({ initialUsers, currentUserId, offices = [] }: UsersManagerProps) {
  const [users, setUsers] = useState<AdminUser[]>(initialUsers);
  const [showAdd, setShowAdd] = useState(false);
  const [addError, setAddError] = useState('');
  const [newRole, setNewRole] = useState('EDITOR');
  const [isPending, startTransition] = useTransition();

  function handleToggle(id: string, active: boolean) {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, active } : u)));
  }

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setAddError('');
    const fd = new FormData(e.currentTarget);
    const form = e.currentTarget;
    startTransition(async () => {
      // Invite-only: the user sets their own password via an emailed link and
      // can also sign in with Google. No password is set by the admin.
      const result = await inviteUserAction(fd);
      if (result.ok) {
        setShowAdd(false);
        form.reset();
        setNewRole('EDITOR');
        window.location.reload();
      } else {
        setAddError(result.error ?? 'Invite failed');
      }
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
              <UserRow key={user.id} user={user} isSelf={user.id === currentUserId} onToggle={handleToggle} />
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label htmlFor="user-role" className="block text-xs font-medium text-gray-700 mb-1">Role</label>
                <select
                  id="user-role"
                  name="role"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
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
