// The web app's maintenance endpoint (app/api/maintenance/route.ts): a POST
// with the team password unlocks the site in that browser, and a GET with one
// of the actions below previews the notice or locks the browser again.

export const MAINTENANCE_ENDPOINT = '/api/maintenance';

export const MAINTENANCE_ACTIONS = { preview: 'preview', lock: 'lock' } as const;

export const maintenanceActionUrl = (action: keyof typeof MAINTENANCE_ACTIONS) =>
  `${MAINTENANCE_ENDPOINT}?${MAINTENANCE_ACTIONS[action]}=1`;
