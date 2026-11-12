import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AgentUser } from '@prisma/client';
import { AppConfig } from '../config/app-config';
import { agentRealm, realmJwtOptions } from '../credential-auth/realm-facts';
import { PortalAuthService } from './portal-auth.service';
import { hashToken } from '../common/crypto.util';
import { fakeAccountDelegate } from '../credential-auth/testing/fake-account-delegate';
import { fakeRefreshTokenDelegate } from '../credential-auth/testing/fake-refresh-token-delegate';

jest.mock('bcrypt', () => ({
  hash: jest.fn(async (plain: string) => `hashed:${plain}`),
  compare: jest.fn(async (plain: string, hash: string) => hash === `hashed:${plain}`),
}));

const SECRET = 'agent-test-secret';
const META = { ip: '1.2.3.4', userAgent: 'ua' };

const baseAgent = {
  id: 'agent-1',
  email: 'agent@wdlc.test',
  firstName: 'Ana',
  lastName: 'Agent',
  phone: null,
  status: 'ACTIVE',
  passwordHash: 'hashed:correct',
  active: true,
  emailVerified: true,
  failedAttempts: 0,
  lockedUntil: null,
  mustChangePassword: false,
  resetToken: null,
  resetTokenExpiry: null,
} as unknown as AgentUser;

function setup(agent: Partial<AgentUser> = {}) {
  const accounts = fakeAccountDelegate<AgentUser>([{ ...baseAgent, ...agent }]);
  const sessions = fakeRefreshTokenDelegate();
  const history: { success: boolean; failReason?: string }[] = [];
  const outbox: string[] = [];
  const config = new AppConfig({ AGENT_JWT_SECRET: SECRET });
  const jwt = new JwtService(realmJwtOptions(agentRealm(config)));
  const service = new PortalAuthService(
    {
      agentUser: accounts,
      agentRefreshToken: sessions,
      agentLoginHistory: { create: async ({ data }: { data: (typeof history)[number] }) => history.push(data) },
    } as never,
    jwt,
    { log: () => undefined } as never,
    { sendPasswordReset: async (to: string) => void outbox.push(to) } as never,
    config,
  );
  return { service, sessions, history, outbox, jwt, account: () => accounts.row('agent-1') };
}

describe('PortalAuthService', () => {
  it('signs an active, verified agent straight in and records the login', async () => {
    const { service, sessions, history, jwt } = setup({ failedAttempts: 2 });

    const result = await service.login('agent@wdlc.test', 'correct', META);

    expect(jwt.verify(result.accessToken, { secret: SECRET, audience: 'wdlc-agent' })).toMatchObject({ sub: 'agent-1', portal: 'agent' });
    expect(sessions.rows).toEqual([expect.objectContaining({ tokenHash: hashToken(result.refreshToken), agentId: 'agent-1' })]);
    expect(result.agent).toMatchObject({ id: 'agent-1', emailVerified: true });
    expect(history).toEqual([expect.objectContaining({ success: true })]);
  });

  it('counts a wrong password toward the lockout and records why it failed', async () => {
    const { service, account, history } = setup();

    await expect(service.login('agent@wdlc.test', 'wrong', META)).rejects.toThrow(UnauthorizedException);
    expect(account().failedAttempts).toBe(1);
    expect(history).toEqual([expect.objectContaining({ success: false, failReason: 'BAD_PASSWORD' })]);
  });

  it.each([
    [{ emailVerified: false }, 'EMAIL_NOT_VERIFIED'],
    [{ active: false }, 'ACCOUNT_INACTIVE'],
    [{ status: 'SUSPENDED' }, 'ACCOUNT_INACTIVE'],
  ])('refuses %j even with the right password', async (state, failReason) => {
    const { service, sessions, history } = setup(state as Partial<AgentUser>);

    await expect(service.login('agent@wdlc.test', 'correct', META)).rejects.toThrow(ForbiddenException);
    expect(sessions.rows).toHaveLength(0);
    expect(history).toEqual([expect.objectContaining({ success: false, failReason })]);
  });

  it('completing a reset link verifies and activates the account', async () => {
    const { service, account } = setup({
      emailVerified: false,
      active: false,
      resetToken: hashToken('tok'),
      resetTokenExpiry: new Date(Date.now() + 60_000),
    });

    await service.resetPassword('tok', 'NewPassw0rd!');

    expect(account()).toMatchObject({ emailVerified: true, active: true, resetToken: null });
    await expect(service.login('agent@wdlc.test', 'NewPassw0rd!', META)).resolves.toHaveProperty('accessToken');
  });

  it('changing the password keeps the caller signed in with a fresh session only', async () => {
    const { service, sessions } = setup({ mustChangePassword: true });
    const before = await service.login('agent@wdlc.test', 'correct', META);

    const after = await service.changePassword('agent-1', { currentPassword: 'correct', newPassword: 'NewPassw0rd!' }, META);

    expect(after.agent).toMatchObject({ mustChangePassword: false });
    const active = sessions.rows.filter((r) => r.revokedAt === null);
    expect(active).toEqual([expect.objectContaining({ tokenHash: hashToken(after.refreshToken) })]);
    await expect(service.refresh(before.refreshToken, META)).rejects.toThrow(UnauthorizedException);
  });

  it.each([[{ status: 'SUSPENDED' }], [{ active: false }]])(
    'refuses to refresh a session once the agent is %j',
    async (state) => {
      const { service, sessions, account } = setup();
      const session = await service.login('agent@wdlc.test', 'correct', META);
      Object.assign(account(), state);

      await expect(service.refresh(session.refreshToken, META)).rejects.toThrow(UnauthorizedException);
      expect(sessions.rows.filter((r) => r.revokedAt === null)).toHaveLength(0);
    },
  );

  it('still refreshes a session for an agent in good standing', async () => {
    const { service } = setup();
    const session = await service.login('agent@wdlc.test', 'correct', META);

    await expect(service.refresh(session.refreshToken, META)).resolves.toHaveProperty('accessToken');
  });

  it.each([[{ status: 'SUSPENDED' }], [{ active: false }]])(
    'answers a forgotten-password request from a %j agent like any other, without sending a link',
    async (state) => {
      const { service, outbox, account } = setup(state as Partial<AgentUser>);

      await expect(service.forgotPassword('agent@wdlc.test')).resolves.toEqual({ ok: true });
      await expect(service.forgotPassword('nobody@wdlc.test')).resolves.toEqual({ ok: true });
      expect(outbox).toEqual([]);
      expect(account().resetToken).toBeNull();
    },
  );

  it('emails a reset link to an agent in good standing', async () => {
    const { service, outbox, account } = setup();

    await expect(service.forgotPassword('agent@wdlc.test')).resolves.toEqual({ ok: true });
    expect(outbox).toEqual(['agent@wdlc.test']);
    expect(account().resetToken).toEqual(expect.any(String));
  });
});
