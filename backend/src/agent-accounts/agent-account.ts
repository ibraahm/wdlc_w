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

interface AgentAccountState {
  active: boolean;
  status: string;
  emailVerified: boolean;
}

/**
 * Whether the agent may act at all: switched on and not suspended. Sign-in,
 * every request on a live token, token refresh and forgot-password all ask this.
 */
export const mayAct = (agent: Pick<AgentAccountState, 'active' | 'status'>): boolean =>
  agent.active && agent.status !== AGENT_STATUS.SUSPENDED;

/** Gate for each request on an existing access token: the agent may act and has a verified email. */
export const mayUseSession = (agent: AgentAccountState): boolean => mayAct(agent) && agent.emailVerified;
