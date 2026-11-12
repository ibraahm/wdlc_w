import { UnauthorizedException, BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AdminUser } from '@prisma/client';
import { AppConfig } from '../config/app-config';
import { adminRealm, realmJwtOptions } from '../credential-auth/realm-facts';
import { MailService } from '../common/mail.service';
import { AdminAuthService } from './admin-auth.service';
import { MAX_FAILED_ATTEMPTS } from '../common/security.constants';
import { hashToken } from '../common/crypto.util';
import { fakeAccountDelegate } from '../credential-auth/testing/fake-account-delegate';
import { fakeRefreshTokenDelegate } from '../credential-auth/testing/fake-refresh-token-delegate';

// Real bcrypt at cost 12 would make this suite slow; a transparent stand-in
// keeps "right password" / "wrong password" meaningful.
jest.mock('bcrypt', () => ({
  hash: jest.fn(async (plain: string) => `hashed:${plain}`),
  compare: jest.fn(async (plain: string, hash: string) => hash === `hashed:${plain}`),
}));
const VALID_CODE = '123456';
jest.mock('./totp.util', () => ({
  ...jest.requireActual('./totp.util'),
  verifyTotp: jest.fn((code: string, secret: string | null) => !!secret && code === '123456'),
}));

const SECRET = 'test-secret';
const META = { ip: '1.2.3.4', userAgent: 'ua' };

const baseUser = {
  id: 'admin-1',
  email: 'admin@wdlc.test',
  name: 'Admin',
  role: 'SUPER_ADMIN',
  passwordHash: 'hashed:correct',
  active: true,
  failedAttempts: 0,
  lockedUntil: null,
  mfaEnabled: false,
  mfaSecret: null,
  mustChangePassword: false,
  regionalOfficeId: null,
  resetToken: null,
  resetTokenExpiry: null,
} as unknown as AdminUser;

const tokenIn = (link: string) => new URL(link).searchParams.get('token') as string;

function setup(user: Partial<AdminUser> | null = {}) {
  const accounts = fakeAccountDelegate<AdminUser>(user ? [{ ...baseUser, ...user }] : []);
  const sessions = fakeRefreshTokenDelegate();
  const auditLog: { action: string; adminId?: string }[] = [];
  const outbox: { to: string; link: string }[] = [];
  const mail: Pick<MailService, 'sendPasswordReset' | 'sendAdminInvite'> = {
    sendPasswordReset: async (to, link) => void outbox.push({ to, link }),
    sendAdminInvite: async (to, link) => void outbox.push({ to, link }),
  };
  const config = new AppConfig({ ADMIN_JWT_SECRET: SECRET, ADMIN_BASE_URL: 'https://admin.test' });
  const jwt = new JwtService(realmJwtOptions(adminRealm(config)));
  const service = new AdminAuthService(
    { adminUser: accounts, adminRefreshToken: sessions } as never,
    jwt,
    { log: (entry: { action: string }) => auditLog.push(entry) } as never,
    mail as never,
    config,
  );
  const actions = () => auditLog.map((e) => e.action);
  const stageOf = (ticket: string) => jwt.verify(ticket, { secret: SECRET, audience: 'wdlc-admin-mfa' }).stage;
  return { service, accounts, sessions, outbox, jwt, auditLog, actions, stageOf, account: () => accounts.row('admin-1') };
}

describe('AdminAuthService', () => {
  describe('login', () => {
    it('requires 2FA enrollment (no session) for a valid password without 2FA', async () => {
      const { service, sessions, stageOf } = setup({ mfaEnabled: false });

      const result = await service.login('admin@wdlc.test', 'correct', META);

      expect(result).toEqual({ mfaSetupRequired: true, ticket: expect.any(String) });
      expect(stageOf(result.ticket)).toBe('enroll');
      expect(sessions.rows).toHaveLength(0);
    });

    it('asks for a code (no session) for a valid password with 2FA on', async () => {
      const { service, sessions, stageOf } = setup({ mfaEnabled: true, mfaSecret: 'SECRET' });

      const result = await service.login('admin@wdlc.test', 'correct', META);

      expect(result).toEqual({ mfaRequired: true, ticket: expect.any(String) });
      expect(stageOf(result.ticket)).toBe('mfa');
      expect(sessions.rows).toHaveLength(0);
    });

    it('finds the account whatever the case or padding of the email', async () => {
      const { service } = setup();

      await expect(service.login('  Admin@WDLC.test ', 'correct', META)).resolves.toHaveProperty('ticket');
    });

    it('rejects and increments failed attempts on a bad password', async () => {
      const { service, account, actions } = setup();

      await expect(service.login('admin@wdlc.test', 'wrong', META)).rejects.toThrow(UnauthorizedException);
      expect(account().failedAttempts).toBe(1);
      expect(actions()).toContain('admin.login.failed');
    });

    it('rejects with the same generic error for an unknown email (no enumeration)', async () => {
      const { service, account } = setup();

      await expect(service.login('nobody@wdlc.test', 'pw', META)).rejects.toThrow('Invalid credentials');
      expect(account().failedAttempts).toBe(0);
    });

    it('blocks login while the account is locked (only after a valid password)', async () => {
      const { service, actions } = setup({ lockedUntil: new Date(Date.now() + 600_000) });

      await expect(service.login('admin@wdlc.test', 'correct', META)).rejects.toThrow('temporarily locked');
      expect(actions()).toContain('admin.login.locked');
    });

    it('does NOT reveal the lock to a wrong password (no enumeration)', async () => {
      const { service } = setup({ lockedUntil: new Date(Date.now() + 600_000) });

      await expect(service.login('admin@wdlc.test', 'wrong', META)).rejects.toThrow('Invalid credentials');
    });

    it('rejects an inactive account even with the right password', async () => {
      const { service } = setup({ active: false });

      await expect(service.login('admin@wdlc.test', 'correct', META)).rejects.toThrow(UnauthorizedException);
    });

    it('locks the account on the final failed attempt', async () => {
      const { service, account } = setup({ failedAttempts: MAX_FAILED_ATTEMPTS - 1 });

      await expect(service.login('admin@wdlc.test', 'wrong', META)).rejects.toThrow(UnauthorizedException);
      expect(account().lockedUntil).toBeInstanceOf(Date);
    });
  });

  describe('second factor', () => {
    const enrolled = { mfaEnabled: true, mfaSecret: 'SECRET' };

    async function ticketFor(ctx: ReturnType<typeof setup>) {
      return (await ctx.service.login('admin@wdlc.test', 'correct', META)).ticket;
    }

    it('issues a session and clears lockout for a valid code', async () => {
      const ctx = setup({ ...enrolled, failedAttempts: 2 });

      const result = await ctx.service.loginWithCode(await ticketFor(ctx), VALID_CODE, META);

      expect(ctx.jwt.verify(result.accessToken, { secret: SECRET, audience: 'wdlc-admin' })).toMatchObject({
        sub: 'admin-1',
        role: 'SUPER_ADMIN',
        portal: 'admin',
      });
      expect(ctx.sessions.rows).toEqual([expect.objectContaining({ tokenHash: hashToken(result.refreshToken), adminId: 'admin-1' })]);
      expect(result.user).toMatchObject({ id: 'admin-1', email: 'admin@wdlc.test' });
      expect(ctx.account()).toMatchObject({ failedAttempts: 0, lockedUntil: null });
      expect(ctx.actions()).toContain('admin.login.success');
    });

    it('counts a wrong code toward lockout', async () => {
      const ctx = setup({ ...enrolled, failedAttempts: MAX_FAILED_ATTEMPTS - 1 });

      await expect(ctx.service.loginWithCode(await ticketFor(ctx), '000000', META)).rejects.toThrow(UnauthorizedException);
      expect(ctx.account().lockedUntil).toBeInstanceOf(Date);
      expect(ctx.sessions.rows).toHaveLength(0);
    });

    it('rejects an expired or forged ticket', async () => {
      const { service } = setup(enrolled);

      await expect(service.loginWithCode('bad', VALID_CODE, META)).rejects.toThrow('sign in again');
    });

    it('rejects an access token presented as a ticket', async () => {
      const ctx = setup(enrolled);
      const { accessToken } = await ctx.service.loginWithCode(await ticketFor(ctx), VALID_CODE, META);

      await expect(ctx.service.loginWithCode(accessToken, VALID_CODE, META)).rejects.toThrow('sign in again');
    });

    it('rejects an enroll ticket once 2FA is already on', async () => {
      const ctx = setup({ mfaEnabled: false });
      const ticket = await ticketFor(ctx);
      Object.assign(ctx.account(), enrolled);

      await expect(ctx.service.enrollSetup(ticket)).rejects.toThrow(UnauthorizedException);
      expect(ctx.account().mfaSecret).toBe('SECRET');
    });

    it('turns 2FA on and signs in when enrollment is confirmed', async () => {
      const ctx = setup({ mfaEnabled: false });
      const ticket = await ticketFor(ctx);

      const { secret } = await ctx.service.enrollSetup(ticket);
      expect(ctx.account().mfaSecret).toBe(secret);
      const result = await ctx.service.enrollConfirm(ticket, VALID_CODE, META);

      expect(ctx.account().mfaEnabled).toBe(true);
      expect(ctx.sessions.rows).toEqual([expect.objectContaining({ tokenHash: hashToken(result.refreshToken) })]);
    });
  });

  describe('refresh', () => {
    async function signedIn(user: Partial<AdminUser> = {}) {
      const ctx = setup({ mfaEnabled: true, mfaSecret: 'SECRET', ...user });
      const { ticket } = await ctx.service.login('admin@wdlc.test', 'correct', META);
      return { ctx, session: await ctx.service.loginWithCode(ticket, VALID_CODE, META) };
    }

    it('swaps a valid refresh token for a new pair', async () => {
      const { ctx, session } = await signedIn();

      const result = await ctx.service.refresh(session.refreshToken, META);

      expect(result.refreshToken).not.toBe(session.refreshToken);
      expect(ctx.jwt.verify(result.accessToken, { secret: SECRET, audience: 'wdlc-admin' }).sub).toBe('admin-1');
      const active = ctx.sessions.rows.filter((r) => r.revokedAt === null);
      expect(active).toEqual([expect.objectContaining({ tokenHash: hashToken(result.refreshToken) })]);
    });

    it('logs reuse, revokes every session and throws when a spent token is replayed', async () => {
      const { ctx, session } = await signedIn();
      await ctx.service.refresh(session.refreshToken, META);

      await expect(ctx.service.refresh(session.refreshToken, META)).rejects.toThrow(UnauthorizedException);
      expect(ctx.auditLog).toContainEqual(expect.objectContaining({ action: 'admin.token.reuse_detected', adminId: 'admin-1' }));
      expect(ctx.sessions.rows.every((r) => r.revokedAt instanceof Date)).toBe(true);
    });

    it('throws without a reuse log when the token is simply unknown', async () => {
      const { service, actions } = setup();

      await expect(service.refresh('never-issued', META)).rejects.toThrow(UnauthorizedException);
      expect(actions()).not.toContain('admin.token.reuse_detected');
    });

    it('rejects when the owner account is now inactive', async () => {
      const { ctx, session } = await signedIn();
      ctx.account().active = false;

      await expect(ctx.service.refresh(session.refreshToken, META)).rejects.toThrow('Account inactive');
    });
  });

  describe('logout', () => {
    it('revokes the presented refresh token', async () => {
      const ctx = setup({ mfaEnabled: true, mfaSecret: 'SECRET' });
      const { ticket } = await ctx.service.login('admin@wdlc.test', 'correct', META);
      const session = await ctx.service.loginWithCode(ticket, VALID_CODE, META);

      await ctx.service.logout(session.refreshToken, 'admin-1');

      await expect(ctx.service.refresh(session.refreshToken, META)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('forgot / reset password', () => {
    it('answers ok for an unknown email without sending anything', async () => {
      const { service, outbox } = setup();

      await expect(service.forgotPassword('nobody@wdlc.test')).resolves.toEqual({ ok: true });
      expect(outbox).toEqual([]);
    });

    it('rejects an expired reset token', async () => {
      const { service } = setup({ resetToken: hashToken('tok'), resetTokenExpiry: new Date(Date.now() - 1000) });

      await expect(service.resetPassword('tok', 'newpassword1234')).rejects.toThrow(BadRequestException);
    });

    it('emails a link that sets the new password, clears the lockout and revokes all sessions', async () => {
      const ctx = setup({ mfaEnabled: true, mfaSecret: 'SECRET' });
      const { ticket } = await ctx.service.login('admin@wdlc.test', 'correct', META);
      await ctx.service.loginWithCode(ticket, VALID_CODE, META);
      Object.assign(ctx.account(), { failedAttempts: 3 });

      await ctx.service.forgotPassword('admin@wdlc.test');
      expect(ctx.outbox).toEqual([{ to: 'admin@wdlc.test', link: expect.stringMatching(/^https:\/\/admin\.test\/reset-password\?token=/) }]);
      const token = tokenIn(ctx.outbox[0].link);
      await ctx.service.resetPassword(token, 'newpassword1234');

      expect(ctx.account()).toMatchObject({ resetToken: null, resetTokenExpiry: null, failedAttempts: 0 });
      expect(ctx.sessions.rows.every((r) => r.revokedAt instanceof Date)).toBe(true);
      expect(ctx.actions()).toContain('admin.password_reset.completed');
      await expect(ctx.service.login('admin@wdlc.test', 'newpassword1234', META)).resolves.toHaveProperty('ticket');
      await expect(ctx.service.resetPassword(token, 'another-password')).rejects.toThrow(BadRequestException);
    });
  });

  describe('changePassword', () => {
    it('refuses a wrong current password', async () => {
      const { service } = setup();

      await expect(service.changePassword('admin-1', 'wrong', 'newpassword1234')).rejects.toThrow(BadRequestException);
    });

    it('sets the new password and clears the forced-change flag', async () => {
      const { service, account } = setup({ mustChangePassword: true });

      await service.changePassword('admin-1', 'correct', 'newpassword1234');

      expect(account().mustChangePassword).toBe(false);
      await expect(service.login('admin@wdlc.test', 'newpassword1234', META)).resolves.toHaveProperty('ticket');
    });
  });

  describe('inviteUser', () => {
    it('rejects a duplicate email', async () => {
      const { service } = setup();

      await expect(service.inviteUser({ email: 'admin@wdlc.test', name: 'X' }, 'actor')).rejects.toThrow(ConflictException);
    });

    it('ties only a regional officer to an office and emails a setup link', async () => {
      const { service, accounts, outbox } = setup();

      const officer = await service.inviteUser({ email: 'ro@wdlc.test', name: 'RO', role: 'REGIONAL_OFFICER', regionalOfficeId: 'office-1' }, 'admin-1');
      const editor = await service.inviteUser({ email: 'ed@wdlc.test', name: 'Ed', regionalOfficeId: 'office-1' }, 'admin-1');

      expect(officer).toMatchObject({ role: 'REGIONAL_OFFICER', regionalOfficeId: 'office-1' });
      expect(editor).toMatchObject({ role: 'EDITOR', regionalOfficeId: null });
      expect(accounts.row(officer.id).resetToken).toBe(hashToken(tokenIn(outbox[0].link)));
    });
  });

  describe('setUserActive', () => {
    it('refuses to deactivate your own account', async () => {
      const { service } = setup();

      await expect(service.setUserActive('admin-1', false, 'admin-1')).rejects.toThrow(ForbiddenException);
    });
  });
});
