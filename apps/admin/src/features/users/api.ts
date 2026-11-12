import { backend } from '@/lib/backend';
import type { AdminUser } from '@/lib/session';

export type InviteUserInput = {
  email: string;
  name: string;
  role?: string;
  regionalOfficeId?: string;
  accessExpiresAt?: string;
};

export const apiListUsers = () => backend.get<AdminUser[]>('/admin/auth/users');

export const apiInviteUser = (data: InviteUserInput) => backend.post<AdminUser>('/admin/auth/users/invite', data);

export const apiResetUserMfa = (id: string) => backend.post<{ ok: boolean }>(`/admin/auth/users/${id}/reset-2fa`);

export const apiSetUserActive = (id: string, active: boolean) =>
  backend.patch<{ id: string; active: boolean }>(`/admin/auth/users/${id}/active`, { active });
