'use server';

import { runAction } from '@/lib/action';
import type { AdminRole } from '@/lib/permissions';
import { apiInviteUser, apiResetUserMfa, apiSetUserActive, apiSetUserRole } from './api';
import { paths } from '@/lib/routes';

const PATHS = [paths.users];

export async function inviteUserAction(formData: FormData) {
  const optional = (name: string) => (formData.get(name) as string) || undefined;
  return runAction(
    () =>
      apiInviteUser({
        email: formData.get('email') as string,
        name: formData.get('name') as string,
        role: optional('role'),
        accessExpiresAt: optional('accessExpiresAt'),
      }),
    PATHS,
  );
}

export async function setUserActiveAction(id: string, active: boolean) {
  return runAction(() => apiSetUserActive(id, active), PATHS);
}

export async function setUserRoleAction(id: string, role: AdminRole) {
  return runAction(() => apiSetUserRole(id, role), PATHS);
}

export async function resetUserMfaAction(id: string) {
  return runAction(() => apiResetUserMfa(id));
}
