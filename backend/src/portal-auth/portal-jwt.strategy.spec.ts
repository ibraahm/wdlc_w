import { UnauthorizedException } from '@nestjs/common';
import { AgentUser } from '@prisma/client';
import { AppConfig } from '../config/app-config';
import { fakeAccountDelegate } from '../credential-auth/testing/fake-account-delegate';
import { PortalJwtStrategy } from './portal-jwt.strategy';

const PAYLOAD = { sub: 'agent-1', email: 'agent@wdlc.test', portal: 'agent' as const };

const baseAgent = {
  id: 'agent-1',
  email: 'agent@wdlc.test',
  firstName: 'Ana',
  lastName: 'Agent',
  status: 'ACTIVE',
  active: true,
  emailVerified: true,
  lockedUntil: null,
} as unknown as AgentUser;

function strategyFor(agent: Partial<AgentUser>) {
  const agentUser = fakeAccountDelegate<AgentUser>([{ ...baseAgent, ...agent }]);
  return new PortalJwtStrategy({ agentUser } as never, new AppConfig({ AGENT_JWT_SECRET: 'agent-test-secret' }));
}

describe('PortalJwtStrategy', () => {
  it.each([[{}], [{ status: 'PENDING' }]])('accepts a live token for an agent in good standing %j', async (state) => {
    await expect(strategyFor(state as Partial<AgentUser>).validate(PAYLOAD)).resolves.toMatchObject({ id: 'agent-1', portal: 'agent' });
  });

  it.each([
    [{ status: 'SUSPENDED' }],
    [{ active: false }],
    [{ emailVerified: false }],
    [{ lockedUntil: new Date(Date.now() + 60_000) }],
  ])('rejects a live token once the agent is %j', async (state) => {
    await expect(strategyFor(state as Partial<AgentUser>).validate(PAYLOAD)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects a token minted for the admin portal', async () => {
    await expect(strategyFor({}).validate({ ...PAYLOAD, portal: 'admin' as never })).rejects.toThrow(UnauthorizedException);
  });
});
