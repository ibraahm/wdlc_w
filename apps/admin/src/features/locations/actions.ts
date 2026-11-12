'use server';

import { runAction } from '@/lib/action';
import * as api from './api';
import type { LocationInput } from './types';

const PATHS = ['/agents'];

export async function createLocationAction(data: LocationInput) {
  return runAction(() => api.apiCreateLocation(data), PATHS);
}

export async function updateLocationAction(id: string, data: Partial<LocationInput>) {
  return runAction(() => api.apiUpdateLocation(id, data), PATHS);
}

export async function toggleLocationActiveAction(id: string, active: boolean) {
  return runAction(() => api.apiToggleLocationActive(id, active), PATHS);
}

export async function deleteLocationAction(id: string) {
  return runAction(() => api.apiDeleteLocation(id), PATHS);
}
