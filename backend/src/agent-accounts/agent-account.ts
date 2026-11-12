import { enumOf } from '../common/enum-of';

export const AGENT_ROLES = ['PRINCIPAL', 'TELLER'] as const;
export type AgentRole = (typeof AGENT_ROLES)[number];

export const AGENT_STATUSES = ['PENDING', 'ACTIVE', 'SUSPENDED'] as const;
export type AgentStatus = (typeof AGENT_STATUSES)[number];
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

interface AgentAccountState {
  active: boolean;
  status: string;
  emailVerified: boolean;
}

/** Gate for starting a session (password or Google sign-in). Email verification is checked separately, and only for passwords. */
export const maySignIn = (agent: Pick<AgentAccountState, 'active' | 'status'>): boolean =>
  agent.active && agent.status !== AGENT_STATUS.SUSPENDED;

/** Gate for each request on an existing access token. Unlike sign-in it does not look at `status`. */
export const mayUseSession = (agent: Pick<AgentAccountState, 'active' | 'emailVerified'>): boolean =>
  agent.active && agent.emailVerified;
