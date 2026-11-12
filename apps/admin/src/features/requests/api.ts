import { backend } from '@/lib/backend';
import type { OfficeRequest, RequestMessage } from './types';

const BASE = '/admin/requests';

export const apiListOfficeRequests = () => backend.get<OfficeRequest[]>(BASE);
export const apiGetOfficeRequest = (id: string) => backend.get<OfficeRequest>(`${BASE}/${id}`);
export const apiUpdateOfficeRequest = (id: string, data: { status?: string; assignee?: string }) =>
  backend.patch<OfficeRequest>(`${BASE}/${id}`, data);
export const apiOfficeRequestMessage = (id: string, body: string) =>
  backend.post<RequestMessage>(`${BASE}/${id}/messages`, { body });
