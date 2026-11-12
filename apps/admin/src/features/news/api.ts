import { backend } from '@/lib/backend';
import type { NewsPost, NewsPostInput } from './types';

export const apiListNewsPosts = () => backend.get<NewsPost[]>('/cms/news/admin/all');
export const apiCreateNewsPost = (data: NewsPostInput) => backend.post<NewsPost>('/cms/news', data);
export const apiUpdateNewsPost = (id: string, data: Partial<NewsPostInput>) =>
  backend.patch<NewsPost>(`/cms/news/${id}`, data);
export const apiDeleteNewsPost = (id: string) => backend.del(`/cms/news/${id}`);
