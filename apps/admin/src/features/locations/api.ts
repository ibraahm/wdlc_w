import { backend } from '@/lib/backend';
import type { AdminLocation, LocationInput } from './types';

const BASE = '/admin/locations';

export const apiListLocations = () => backend.get<AdminLocation[]>(BASE);
export const apiCreateLocation = (data: LocationInput) => backend.post<AdminLocation>(BASE, data);
export const apiUpdateLocation = (id: string, data: Partial<LocationInput>) =>
  backend.patch<AdminLocation>(`${BASE}/${id}`, data);
export const apiToggleLocationActive = (id: string, active: boolean) =>
  backend.patch<AdminLocation>(`${BASE}/${id}/active`, { active });
export const apiDeleteLocation = (id: string) => backend.del(`${BASE}/${id}`);
