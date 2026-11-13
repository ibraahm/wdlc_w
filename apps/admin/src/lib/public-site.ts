import { REVALIDATE_PATH, REVALIDATE_TOKEN_HEADER, type CacheTag } from '@wdlc/shared/public-site/revalidation';
import { REVALIDATE_SECRET, WEB_URL_FOR_SERVER } from './env';

// The public website is a separate Next app, so revalidatePath in the admin
// only refreshes the admin. This pings the web app's revalidate webhook so the
// tagged read (site settings or the network map - the only two the web app
// tags) is refreshed on the live site at once. Everything else the console
// publishes (news, menus, pages, agent locations) appears when the web app's
// own 60-120s cache expires.
// Best-effort: if the web URL/secret isn't configured, or the ping fails, the
// web's own 60s revalidation still catches up.
export async function revalidatePublicSite(tag: CacheTag): Promise<void> {
  if (!WEB_URL_FOR_SERVER) return;
  try {
    await fetch(`${WEB_URL_FOR_SERVER.replace(/\/$/, '')}${REVALIDATE_PATH}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(REVALIDATE_SECRET ? { [REVALIDATE_TOKEN_HEADER]: REVALIDATE_SECRET } : {}),
      },
      body: JSON.stringify({ tag }),
      cache: 'no-store',
    });
  } catch {
    // best-effort, see above
  }
}
