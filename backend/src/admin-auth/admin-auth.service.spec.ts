import { Test } from '@nestjs/testing';
import { UnauthorizedException, BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
jest.mock('bcrypt', () => ({
  compare: jest.fn(),
  hash: jest.fn().mockResolvedValue('new-hash'),
}));
jest.mock('./totp.util', () => ({
  ...jest.requireActual('./totp.util'),
  verifyTotp: jest.fn(),
}));
import { verifyTotp } from './totp.util';
import { AdminAuthService } from './admin-auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { MailService } from '../common/mail.service';
import { RefreshTokenService } from '../common/refresh-token.service';
import { MAX_FAILED_ATTEMPTS } from '../common/security.constants';

describe('AdminAuthService', () => {
  let service: AdminAuthService;
  let prisma: { adminUser: Record<string, jest.Mock>; adminRefreshToken: Record<string, jest.Mock> };
  let tokens: { rotate: jest.Mock; issue: jest.Mock; revoke: jest.Mock; revokeAll: jest.Mock };
  let audit: { log: jest.Mock };
  let mail: { sendPasswordReset: jest.Mock };
  let jwt: { signAsync: jest.Mock; verifyAsync: jest.Mock };

  const baseUser = {
    id: 'admin-1',
    email: 'admin@wdlc.test',
    name: 'Admin',
    role: 'SUPER_ADMIN',
    active: true,
    passwordHash: 'hash',
    failedAttempts: 0,
    lockedUntil: null,
  };

  beforeEach(async () => {
    process.env.ADMIN_JWT_SECRET = 'test-secret';
    prisma = {
      adminUser: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
        create: jest.fn(),
        findMany: jest.fn(),
      },
      adminRefreshToken: {},
    };
    // login() looks up by email case-insensitively via findFirst; share the mock
    // with findUnique so existing test setups apply to both.
    prisma.adminUser.findFirst = prisma.adminUser.findUnique;
    tokens = {
      rotate: jest.fn(),
      issue: jest.fn().mockResolvedValue('raw-refresh'),
      revoke: jest.fn().mockResolvedValue(undefined),
      revokeAll: jest.fn().mockResolvedValue(undefined),
    };
    audit = { log: jest.fn().mockResolvedValue(undefined) };
    mail = { sendPasswordReset: jest.fn().mockResolvedValue(undefined) };
    jwt = { signAsync: jest.fn().mockResolvedValue('access-token'), verifyAsync: jest.fn() };

    const moduleRef = await Test.createTestingModule({
      providers: [
        AdminAuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
        { provide: AuditService, useValue: audit },
        { provide: MailService, useValue: mail },
        { provide: RefreshTokenService, useValue: tokens },
      ],
    }).compile();

    service = moduleRef.get(AdminAuthService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('login', () => {
    it('requires 2FA enrollment (no session) for a valid password without 2FA', async () => {
      prisma.adminUser.findUnique.mockResolvedValue({ ...baseUser, mfaEnabled: false });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.login('admin@wdlc.test', 'correct', '1.2.3.4', 'ua');

      expect(result).toEqual({ mfaSetupRequired: true, ticket: 'access-token' });
      expect(jwt.signAsync).toHaveBeenCalledWith(
        { sub: 'admin-1', stage: 'enroll' },
        expect.objectContaining({ audience: 'wdlc-admin-mfa' }),
      );
      expect(tokens.issue).not.toHaveBeenCalled();
    });

    it('asks for a code (no session) for a valid password with 2FA on', async () => {
      prisma.adminUser.findUnique.mockResolvedValue({ ...baseUser, mfaEnabled: true });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await service.login('admin@wdlc.test', 'correct');

      expect(result).toEqual({ mfaRequired: true, ticket: 'access-token' });
      expect(tokens.issue).not.toHaveBeenCalled();
    });

    it('rejects and increments failed attempts on a bad password', async () => {
      prisma.adminUser.findUnique.mockResolvedValue(baseUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.login('admin@wdlc.test', 'wrong')).rejects.toThrow(UnauthorizedException);
      expect(prisma.adminUser.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ failedAttempts: 1 }) }),
      );
      expect(audit.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'admin.login.failed' }));
    });

    it('rejects with the same generic error for an unknown email (no enumeration)', async () => {
      prisma.adminUser.findUnique.mockResolvedValue(null);

      await expect(service.login('nobody@wdlc.test', 'pw')).rejects.toThrow('Invalid credentials');
      expect(prisma.adminUser.update).not.toHaveBeenCalled();
    });

    it('blocks login while the account is locked (only after a valid password)', async () => {
      prisma.adminUser.findUnique.mockResolvedValue({
        ...baseUser,
        lockedUntil: new Date(Date.now() + 600_000),
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await expect(service.login('admin@wdlc.test', 'correct')).rejects.toThrow('temporarily locked');
      expect(audit.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'admin.login.locked' }));
    });

    it('does NOT reveal the lock to a wrong password (no enumeration)', async () => {
      prisma.adminUser.findUnique.mockResolvedValue({
        ...baseUser,
        lockedUntil: new Date(Date.now() + 600_000),
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.login('admin@wdlc.test', 'wrong')).rejects.toThrow('Invalid credentials');
    });

    it('rejects an inactive account even with the right password', async () => {
      prisma.adminUser.findUnique.mockResolvedValue({ ...baseUser, active: false });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      await expect(service.login('admin@wdlc.test', 'correct')).rejects.toThrow(UnauthorizedException);
    });

    it('locks the account on the final failed attempt', async () => {
      prisma.adminUser.findUnique.mockResolvedValue({ ...baseUser, failedAttempts: MAX_FAILED_ATTEMPTS - 1 });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.login('admin@wdlc.test', 'wrong')).rejects.toThrow(UnauthorizedException);
      expect(prisma.adminUser.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ lockedUntil: expect.any(Date) }) }),
      );
    });
  });

  describe('second factor', () => {
    const enrolled = { ...baseUser, mfaEnabled: true, mfaSecret: 'SECRET' };

    it('issues a session and clears lockout for a valid code', async () => {
      jwt.verifyAsync.mockResolvedValue({ sub: 'admin-1', stage: 'mfa' });
      prisma.adminUser.findUnique.mockResolvedValue(enrolled);
      (verifyTotp as jest.Mock).mockReturnValue(true);

      const result = await service.loginWithCode('ticket', '123456');

      expect(result.refreshToken).toBe('raw-refresh');
      expect(prisma.adminUser.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ failedAttempts: 0, lockedUntil: null }) }),
      );
      expect(audit.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'admin.login.success' }));
    });

    it('counts a wrong code toward lockout', async () => {
      jwt.verifyAsync.mockResolvedValue({ sub: 'admin-1', stage: 'mfa' });
      prisma.adminUser.findUnique.mockResolvedValue({ ...enrolled, failedAttempts: MAX_FAILED_ATTEMPTS - 1 });
      (verifyTotp as jest.Mock).mockReturnValue(false);

      await expect(service.loginWithCode('ticket', '000000')).rejects.toThrow(UnauthorizedException);
      expect(prisma.adminUser.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ lockedUntil: expect.any(Date) }) }),
      );
      expect(tokens.issue).not.toHaveBeenCalled();
    });

    it('rejects an expired or forged ticket', async () => {
      jwt.verifyAsync.mockRejectedValue(new Error('jwt expired'));

      await expect(service.loginWithCode('bad', '123456')).rejects.toThrow('sign in again');
    });

    it('rejects an enroll ticket once 2FA is already on', async () => {
      jwt.verifyAsync.mockResolvedValue({ sub: 'admin-1', stage: 'enroll' });
      prisma.adminUser.findUnique.mockResolvedValue(enrolled);

      await expect(service.enrollSetup('ticket')).rejects.toThrow(UnauthorizedException);
      expect(prisma.adminUser.update).not.toHaveBeenCalled();
    });

    it('turns 2FA on and signs in when enrollment is confirmed', async () => {
      jwt.verifyAsync.mockResolvedValue({ sub: 'admin-1', stage: 'enroll' });
      prisma.adminUser.findUnique.mockResolvedValue({ ...baseUser, mfaEnabled: false, mfaSecret: 'SECRET' });
      (verifyTotp as jest.Mock).mockReturnValue(true);

      const result = await service.enrollConfirm('ticket', '123456');

      expect(prisma.adminUser.update).toHaveBeenCalledWith({ where: { id: 'admin-1' }, data: { mfaEnabled: true } });
      expect(result.refreshToken).toBe('raw-refresh');
    });
  });

  describe('refresh', () => {
    it('issues new tokens on a valid rotation', async () => {
      tokens.rotate.mockResolvedValue({ valid: true, reuseDetected: false, ownerId: 'admin-1' });
      prisma.adminUser.findUnique.mockResolvedValue(baseUser);

      const result = await service.refresh('raw');

      expect(result.accessToken).toBe('access-token');
      expect(tokens.issue).toHaveBeenCalled();
    });

    it('logs reuse and throws when rotation reports reuse', async () => {
      tokens.rotate.mockResolvedValue({ valid: false, reuseDetected: true, ownerId: 'admin-1' });

      await expect(service.refresh('raw', '1.2.3.4')).rejects.toThrow(UnauthorizedException);
      expect(audit.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'admin.token.reuse_detected', adminId: 'admin-1' }),
      );
    });

    it('throws without a reuse log when the token is simply invalid', async () => {
      tokens.rotate.mockResolvedValue({ valid: false, reuseDetected: false });

      await expect(service.refresh('raw')).rejects.toThrow(UnauthorizedException);
      expect(audit.log).not.toHaveBeenCalled();
    });

    it('rejects when the owner account is now inactive', async () => {
      tokens.rotate.mockResolvedValue({ valid: true, reuseDetected: false, ownerId: 'admin-1' });
      prisma.adminUser.findUnique.mockResolvedValue({ ...baseUser, active: false });

      await expect(service.refresh('raw')).rejects.toThrow('Account inactive');
    });
  });

  describe('resetPassword', () => {
    it('rejects an expired reset token', async () => {
      prisma.adminUser.findUnique.mockResolvedValue({ ...baseUser, resetTokenExpiry: new Date(Date.now() - 1000) });

      await expect(service.resetPassword('tok', 'newpassword1234')).rejects.toThrow(BadRequestException);
    });

    it('rotates the password and revokes all sessions on success', async () => {
      prisma.adminUser.findUnique.mockResolvedValue({ ...baseUser, resetTokenExpiry: new Date(Date.now() + 60_000) });
      (bcrypt.hash as jest.Mock).mockResolvedValue('new-hash');

      await service.resetPassword('tok', 'newpassword1234');

      expect(tokens.revokeAll).toHaveBeenCalledWith(prisma.adminRefreshToken, 'adminId', 'admin-1');
      expect(audit.log).toHaveBeenCalledWith(expect.objectContaining({ action: 'admin.password_reset.completed' }));
    });
  });

  describe('createUser', () => {
    it('rejects a duplicate email', async () => {
      prisma.adminUser.findUnique.mockResolvedValue(baseUser);

      await expect(
        service.createUser({ email: 'admin@wdlc.test', name: 'X', password: 'longpassword12', role: 'EDITOR' }, 'actor'),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('setUserActive', () => {
    it('refuses to deactivate your own account', async () => {
      await expect(service.setUserActive('admin-1', false, 'admin-1')).rejects.toThrow(ForbiddenException);
    });
  });
});
