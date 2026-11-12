import { REVALIDATE_SECRET, WEB_URL_FOR_SERVER } from './env';

// The public website is a separate Next app, so revalidatePath in the admin
// only refreshes the admin. Ping the web app's revalidate webhook so
// admin-driven public changes appear on the live site immediately instead of
// waiting on its 60s ISR cache. The `tag` selects which tagged fetch to bust:
//   'cms-settings' - announcement banner, maintenance mode, feature flags, footer
//   'cms-network'  - network map, Send Money widget, hub, and corridor pages
// Best-effort: if the web URL/secret isn't configured, or the ping fails, the
// web's own 60s revalidation still catches up.
export async function revalidatePublicSite(tag: 'cms-settings' | 'cms-network'): Promise<void> {
  if (!WEB_URL_FOR_SERVER) return;
  try {
    await fetch(`${WEB_URL_FOR_SERVER.replace(/\/$/, '')}/api/revalidate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(REVALIDATE_SECRET ? { 'x-revalidate-token': REVALIDATE_SECRET } : {}),
      },
      body: JSON.stringify({ tag }),
      cache: 'no-store',
    });
  } catch {
    // best-effort, see above
  }
}
