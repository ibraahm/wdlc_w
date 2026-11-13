import { backend } from '@/lib/backend';
import type { AgentBranch, RegionalOffice, RegionalOfficeInput } from './types';

export const apiListBranches = () => backend.get<AgentBranch[]>('/admin/agent-dd/branches');

const OFFICES = '/admin/regional-offices';
export const apiListRegionalOffices = () => backend.get<RegionalOffice[]>(OFFICES);
export const apiCreateRegionalOffice = (data: RegionalOfficeInput) => backend.post<RegionalOffice>(OFFICES, data);
export const apiUpdateRegionalOffice = (id: string, data: RegionalOfficeInput) =>
  backend.patch<RegionalOffice>(`${OFFICES}/${id}`, data);
export const apiDeleteRegionalOffice = (id: string) => backend.del(`${OFFICES}/${id}`);
