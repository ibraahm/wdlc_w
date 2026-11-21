import { backend } from '@/lib/backend';
import type { AdminRole } from '@/lib/permissions';
import type { UserRow } from './types';

export type InviteUserInput = {
  email: string;
  name: string;
  role?: string;
  accessExpiresAt?: string;
};

export const apiListUsers = () => backend.get<UserRow[]>('/admin/auth/users');

export const apiInviteUser = (data: InviteUserInput) => backend.post<UserRow>('/admin/auth/users/invite', data);

export const apiResetUserMfa = (id: string) => backend.post<{ ok: boolean }>(`/admin/auth/users/${id}/reset-2fa`);

export const apiSetUserActive = (id: string, active: boolean) =>
  backend.patch<{ id: string; active: boolean }>(`/admin/auth/users/${id}/active`, { active });

export const apiSetUserRole = (id: string, role: AdminRole) =>
  backend.patch<UserRow>(`/admin/auth/users/${id}/role`, { role });
