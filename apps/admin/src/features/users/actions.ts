'use server';

import { runAction } from '@/lib/action';
import { apiInviteUser, apiResetUserMfa, apiSetUserActive } from './api';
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
        regionalOfficeId: optional('regionalOfficeId'),
        accessExpiresAt: optional('accessExpiresAt'),
      }),
    PATHS,
  );
}

export async function setUserActiveAction(id: string, active: boolean) {
  return runAction(() => apiSetUserActive(id, active), PATHS);
}

export async function resetUserMfaAction(id: string) {
  return runAction(() => apiResetUserMfa(id));
}
