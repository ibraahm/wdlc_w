import { backend } from '@/lib/backend';
import type { NavItem, NavItemInput } from './types';

export const apiListNav = () => backend.get<NavItem[]>('/cms/nav/admin');
export const apiCreateNavItem = (data: NavItemInput) => backend.post<NavItem>('/cms/nav', data);
export const apiUpdateNavItem = (id: string, data: Partial<NavItemInput>) =>
  backend.patch<NavItem>(`/cms/nav/${id}`, data);
export const apiDeleteNavItem = (id: string) => backend.del(`/cms/nav/${id}`);
