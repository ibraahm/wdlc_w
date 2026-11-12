import { backend } from '@/lib/backend';
import type { Partner } from './types';

export const apiListPartners = () => backend.get<Partner[]>('/cms/partners/admin');
export const apiCreatePartner = (data: Partial<Partner>) => backend.post<Partner>('/cms/partners', data);
export const apiUpdatePartner = (id: string, data: Partial<Partner>) =>
  backend.patch<Partner>(`/cms/partners/${id}`, data);
export const apiDeletePartner = (id: string) => backend.del(`/cms/partners/${id}`);
