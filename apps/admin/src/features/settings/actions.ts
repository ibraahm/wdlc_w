'use server';

import { runAction } from '@/lib/action';
import { revalidatePublicSite } from '@/lib/public-site';
import { apiSetSetting } from './api';

const PATHS = ['/settings'];

export async function saveSettingsAction(entries: { key: string; value: unknown }[]) {
  return runAction(async () => {
    await Promise.all(entries.map(({ key, value }) => apiSetSetting(key, value)));
    await revalidatePublicSite('cms-settings');
  }, PATHS);
}

/** A raw key/value pair from the advanced editor; not announced to the public site. */
export async function addSettingAction(formData: FormData) {
  return runAction(() => apiSetSetting(formData.get('key') as string, formData.get('value') as string), PATHS);
}
