import { enumOf } from '../common/enum-of';

export const STAFF_ROLES = ['PRINCIPAL', 'TELLER'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

const STAFF_STATUSES = ['PENDING', 'ACTIVE', 'SUSPENDED'] as const;
export const STAFF_STATUS = enumOf(STAFF_STATUSES);

// `AgentUser.passwordHash` is a required column left over from the retired agent portal; it holds this until a schema migration drops it.
export const leftoverPasswordHash = () => 'no-login';
