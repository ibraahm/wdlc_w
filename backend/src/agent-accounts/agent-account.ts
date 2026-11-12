import { enumOf } from '../common/enum-of';

export const AGENT_ROLES = ['PRINCIPAL', 'TELLER'] as const;
export type AgentRole = (typeof AGENT_ROLES)[number];

const AGENT_STATUSES = ['PENDING', 'ACTIVE', 'SUSPENDED'] as const;
export const AGENT_STATUS = enumOf(AGENT_STATUSES);

/**
 * What proving mailbox control (verification link, setup/reset link, an admin
 * vouching for the user) does to an agent account: verified, switched on, and
 * any outstanding verification link spent.
 */
export const VERIFIED_AND_ACTIVE = {
  emailVerified: true,
  active: true,
  emailVerifyToken: null,
  emailVerifyExpiry: null,
} as const;
