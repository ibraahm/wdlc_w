import { backend } from '@/lib/backend';
import type { NetworkCountry } from './types';

export const apiListNetworkCountries = () => backend.get<NetworkCountry[]>('/cms/network/admin');
export const apiCreateNetworkCountry = (data: Partial<NetworkCountry>) =>
  backend.post<NetworkCountry>('/cms/network', data);
export const apiUpdateNetworkCountry = (id: string, data: Partial<NetworkCountry>) =>
  backend.patch<NetworkCountry>(`/cms/network/${id}`, data);
export const apiDeleteNetworkCountry = (id: string) => backend.del(`/cms/network/${id}`);
