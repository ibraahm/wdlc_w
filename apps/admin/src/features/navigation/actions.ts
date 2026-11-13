'use server';

import { runAction } from '@/lib/action';
import * as api from './api';
import type { NavItemInput } from './types';
import { paths } from '@/lib/routes';

const PATHS = [paths.navigation];

export async function createNavItemAction(data: NavItemInput) {
  return runAction(() => api.apiCreateNavItem(data), PATHS);
}

export async function updateNavItemAction(id: string, data: Partial<NavItemInput>) {
  return runAction(() => api.apiUpdateNavItem(id, data), PATHS);
}

export async function deleteNavItemAction(id: string) {
  return runAction(() => api.apiDeleteNavItem(id), PATHS);
}
