import { backend } from '@/lib/backend';
import type { AgentBranch, RegionalOffice, RegionalOfficeInput } from './types';

export const apiListBranches = () => backend.get<AgentBranch[]>('/admin/agent-dd/branches');

const USERS = '/admin/agent-dd/users';
export const apiResendBranchUserSetup = (userId: string) => backend.post<void>(`${USERS}/${userId}/resend-setup`);
export const apiVerifyBranchUser = (userId: string) => backend.post<void>(`${USERS}/${userId}/verify`);
export const apiGenerateBranchUserPassword = (userId: string) =>
  backend.post<{ email: string; password: string }>(`${USERS}/${userId}/generate-password`);

const OFFICES = '/admin/regional-offices';
export const apiListRegionalOffices = () => backend.get<RegionalOffice[]>(OFFICES);
export const apiCreateRegionalOffice = (data: RegionalOfficeInput) => backend.post<RegionalOffice>(OFFICES, data);
export const apiUpdateRegionalOffice = (id: string, data: RegionalOfficeInput) =>
  backend.patch<RegionalOffice>(`${OFFICES}/${id}`, data);
export const apiDeleteRegionalOffice = (id: string) => backend.del(`${OFFICES}/${id}`);
