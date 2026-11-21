import type { AdminRole } from '@/lib/permissions';

/** One row of the Users list. */
export type UserRow = {
  id: string;
  email: string;
  name: string;
  /** The role the account acts with; null when its stored role is retired and it cannot sign in. */
  role: AdminRole | null;
  /** The role as saved, which may be a retired one the API maps to `role`. */
  storedRole: string;
  active?: boolean;
};
