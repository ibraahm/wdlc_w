import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AdminUser } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';
import { AuditEntry, AuditService } from '../audit/audit.service';
import { MailService } from '../common/mail.service';
import { RequestMeta } from '../common/request-meta.decorator';
import { generateBase32Secret, verifyTotp, otpauthUrl } from './totp.util';
import { hashToken } from '../common/crypto.util';
import { isLocked, nextFailedAttempt, CLEAR_LOCKOUT } from '../common/lockout.util';
import { verifyPassword } from '../common/password.util';
import {
  ADMIN_RT_DAYS,
  BCRYPT_ROUNDS,
  JWT_AUDIENCE_ADMIN_MFA,
  ADMIN_MFA_TICKET_EXPIRES,
} from '../common/security.constants';
import { resetLinkToken, setupLinkToken, unusablePasswordHash } from '../common/link-token';
import { verifiedGoogleEmail } from './google-identity';
import { RefreshTokenStore } from './refresh-token.store';
import { AdminInviteUserDto } from './dto/admin-auth.dto';
import { AdminRole } from '../auth/admin-roles';
import { RETIRED_ROLE_MESSAGE, effectiveRole } from '../auth/effective-role';

// 'mfa' = enrolled, must enter a code; 'enroll' = 2FA is mandatory but not yet set up.
type MfaStage = 'mfa' | 'enroll';
type MfaStepUp = { mfaRequired: true; ticket: string } | { mfaSetupRequired: true; ticket: string };

const ACCOUNT_INACTIVE_MESSAGE = 'Account is not active - contact support';
const ACCOUNT_LOCKED_MESSAGE = 'Account temporarily locked - try again later';

const publicUser = (u: AdminUser) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: effectiveRole(u.role),
  mustChangePassword: !!u.mustChangePassword,
});

type ListedUser = Pick<AdminUser, 'id' | 'email' | 'name' | 'role' | 'active' | 'lastLoginAt' | 'failedAttempts' | 'lockedUntil'>;

/** A row of the user-management list: the role the account acts with, next to the one stored on it. */
const listedUser = (u: ListedUser) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: effectiveRole(u.role),
  storedRole: u.role,
  active: u.active,
  lastLoginAt: u.lastLoginAt,
  failedAttempts: u.failedAttempts,
  lockedUntil: u.lockedUntil,
});

/**
 * Admin sign-in: password check with lockout or Google identity, then the
 * mandatory second factor, access/refresh tokens, forgot / reset / change
 * password, and managing the admin accounts themselves.
 */
@Injectable()
export class AdminAuthService {
  private readonly sessions: RefreshTokenStore;

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private audit: AuditService,
    private mail: MailService,
    private config: AppConfig,
  ) {
    this.sessions = new RefreshTokenStore(prisma.adminRefreshToken, ADMIN_RT_DAYS);
  }

  private record(action: string, adminId: string | undefined, extra: Partial<AuditEntry> = {}): void {
    this.audit.log({ action: `admin.${action}`, ...(adminId ? { adminId } : {}), ...extra });
  }

  /** Where the admin console takes a reset or first-password token. */
  private resetLink(token: string): string {
    return `${this.config.adminUrl}/reset-password?token=${token}`;
  }

  /**
   * Resolves an email + password to its account, or throws. Unknown emails and
   * wrong passwords are indistinguishable to the caller; the lockout is only
   * revealed to someone who has the right password.
   */
  private async checkCredentials(email: string, password: string, meta: RequestMeta): Promise<AdminUser> {
    // Matched case-insensitively (and trimmed) so a different-case address than
    // the one on file doesn't read as wrong credentials.
    const user = await this.prisma.adminUser.findFirst({ where: { email: { equals: email.trim(), mode: 'insensitive' } } });

    // Always verify the password (dummy compare when the account is missing) so
    // neither the response nor its timing reveals whether the email exists.
    const passwordValid = await verifyPassword(password, user?.passwordHash);

    if (!user || !passwordValid) {
      if (user) {
        await this.prisma.adminUser.update({ where: { id: user.id }, data: nextFailedAttempt(user.failedAttempts) });
        this.record('login.failed', user.id, meta);
      }
      throw new UnauthorizedException('Invalid credentials');
    }

    if (isLocked(user.lockedUntil)) {
      this.record('login.locked', user.id, meta);
      throw new UnauthorizedException(ACCOUNT_LOCKED_MESSAGE);
    }
    return user;
  }

  private async issueTokens(user: AdminUser, meta: RequestMeta) {
    // `portal` is no longer checked; it stays in the token so a rollback to a build that still checks it accepts these sessions.
    const accessToken = await this.jwt.signAsync({ sub: user.id, email: user.email, role: effectiveRole(user.role), portal: 'admin' });
    const refreshToken = await this.sessions.issue(user.id, meta);
    return { accessToken, refreshToken };
  }

  // Two-factor is mandatory for every admin, so a correct password never yields
  // a session on its own - only a ticket for the code (or enrollment) step.
  async login(email: string, password: string, meta: RequestMeta): Promise<MfaStepUp> {
    const user = await this.checkCredentials(email, password, meta);
    if (!user.active) {
      this.record('login.inactive', user.id, meta);
      throw new UnauthorizedException(ACCOUNT_INACTIVE_MESSAGE);
    }
    this.assertRoleInUse(user, meta);
    return this.stepUp(user, meta);
  }

  // Google replaces the password, not the second factor. It only ever proves
  // the identity of an account that already exists.
  async loginWithGoogle(credential: string, meta: RequestMeta): Promise<MfaStepUp> {
    const email = await verifiedGoogleEmail(this.config.adminGoogleClientId, credential);
    const user = await this.prisma.adminUser.findUnique({ where: { email } });
    if (!user) {
      this.record('login.google.no_account', undefined, { entity: 'AdminUser', after: { email }, ip: meta.ip, userAgent: meta.userAgent });
      throw new ForbiddenException('No admin account is linked to this Google email.');
    }
    if (isLocked(user.lockedUntil)) throw new UnauthorizedException(ACCOUNT_LOCKED_MESSAGE);
    if (!user.active) throw new UnauthorizedException(ACCOUNT_INACTIVE_MESSAGE);
    this.assertRoleInUse(user, meta);

    this.record('login.google.verified', user.id, meta);
    return this.stepUp(user, meta);
  }

  // Checked only once the caller has proved who they are, so the refusal
  // tells nothing to someone guessing passwords.
  private assertRoleInUse(user: AdminUser, meta?: RequestMeta): void {
    if (effectiveRole(user.role)) return;
    if (meta) this.record('login.retired_role', user.id, { ...meta, after: { role: user.role } });
    throw new ForbiddenException(RETIRED_ROLE_MESSAGE);
  }

  async mfaStatus(adminId: string) {
    const user = await this.prisma.adminUser.findUnique({ where: { id: adminId }, select: { mfaEnabled: true } });
    return { enabled: !!user?.mfaEnabled };
  }

  private async stepUp(user: AdminUser, meta: RequestMeta): Promise<MfaStepUp> {
    const stage: MfaStage = user.mfaEnabled ? 'mfa' : 'enroll';
    const ticket = await this.jwt.signAsync({ sub: user.id, stage }, { expiresIn: ADMIN_MFA_TICKET_EXPIRES, audience: JWT_AUDIENCE_ADMIN_MFA });
    // The code step's outcome (success / mfa_failed) is what gets logged; issuing
    // the ticket itself is only worth recording when it forces enrollment.
    if (stage === 'enroll') this.record('login.mfa_enroll_required', user.id, meta);
    return stage === 'mfa' ? { mfaRequired: true, ticket } : { mfaSetupRequired: true, ticket };
  }

  // Resolve a ticket back to its admin, re-checking account state and that the
  // ticket's stage still matches (an enroll ticket is useless once 2FA is on).
  private async redeemTicket(ticket: string, stage: MfaStage) {
    let payload: { sub?: string; stage?: string };
    try {
      payload = await this.jwt.verifyAsync(ticket, { audience: JWT_AUDIENCE_ADMIN_MFA });
    } catch {
      throw new UnauthorizedException('Your sign-in session expired. Please sign in again.');
    }
    if (payload.stage !== stage || !payload.sub) throw new UnauthorizedException('Please sign in again.');
    const user = await this.prisma.adminUser.findUnique({ where: { id: payload.sub } });
    if (!user || !user.active) throw new UnauthorizedException(ACCOUNT_INACTIVE_MESSAGE);
    if (isLocked(user.lockedUntil)) throw new UnauthorizedException(ACCOUNT_LOCKED_MESSAGE);
    if (user.mfaEnabled !== (stage === 'mfa')) throw new UnauthorizedException('Please sign in again.');
    this.assertRoleInUse(user);
    return user;
  }

  // Wrong codes count toward the same lockout as wrong passwords, so a ticket
  // can't be used to brute-force the 6-digit space.
  private async checkCode(user: AdminUser, code: string, meta: RequestMeta) {
    if (verifyTotp(code, user.mfaSecret)) return;
    await this.prisma.adminUser.update({ where: { id: user.id }, data: nextFailedAttempt(user.failedAttempts) });
    this.record('login.mfa_failed', user.id, meta);
    throw new UnauthorizedException('That code is not valid. Try again.');
  }

  private async completeLogin(user: AdminUser, meta: RequestMeta) {
    await this.prisma.adminUser.update({ where: { id: user.id }, data: { ...CLEAR_LOCKOUT, lastLoginAt: new Date() } });
    this.record('login.success', user.id, meta);
    return { ...(await this.issueTokens(user, meta)), user: publicUser(user) };
  }

  async loginWithCode(ticket: string, code: string, meta: RequestMeta) {
    const user = await this.redeemTicket(ticket, 'mfa');
    await this.checkCode(user, code, meta);
    return this.completeLogin(user, meta);
  }

  // Enrollment: issue a fresh secret (re-callable, e.g. if the QR was lost), then
  // confirm a code from it to switch 2FA on and finish signing in.
  async enrollSetup(ticket: string) {
    const user = await this.redeemTicket(ticket, 'enroll');
    const secret = generateBase32Secret();
    await this.prisma.adminUser.update({ where: { id: user.id }, data: { mfaSecret: secret } });
    return { secret, otpauthUrl: otpauthUrl(secret, user.email) };
  }

  async enrollConfirm(ticket: string, code: string, meta: RequestMeta) {
    const user = await this.redeemTicket(ticket, 'enroll');
    if (!user.mfaSecret) throw new BadRequestException('Start setup first.');
    await this.checkCode(user, code, meta);
    await this.prisma.adminUser.update({ where: { id: user.id }, data: { mfaEnabled: true } });
    this.record('mfa.enable', user.id, meta);
    return this.completeLogin(user, meta);
  }

  async refresh(rawToken: string, meta: RequestMeta) {
    const outcome = await this.sessions.rotate(rawToken);
    if (!outcome.valid || !outcome.ownerId) {
      if (outcome.reuseDetected) this.record('token.reuse_detected', outcome.ownerId, { ip: meta.ip });
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const user = await this.prisma.adminUser.findUnique({ where: { id: outcome.ownerId } });
    if (!user || !user.active) throw new UnauthorizedException('Account inactive');
    if (!effectiveRole(user.role)) throw new UnauthorizedException(RETIRED_ROLE_MESSAGE);
    return { ...(await this.issueTokens(user, meta)), user: publicUser(user) };
  }

  async logout(rawToken: string, userId: string) {
    await this.sessions.revoke(rawToken, userId);
    this.record('logout', userId);
    return { ok: true };
  }

  /** Always answers `{ ok: true }` so the response never reveals whether the account exists. */
  async forgotPassword(email: string) {
    const user = await this.prisma.adminUser.findUnique({ where: { email } });
    if (!user || !user.active) return { ok: true };

    const reset = resetLinkToken();
    await this.prisma.adminUser.update({ where: { id: user.id }, data: reset.columns });
    void this.mail.sendPasswordReset(email, this.resetLink(reset.raw));
    this.record('password_reset.requested', user.id);
    return { ok: true };
  }

  async resetPassword(token: string, newPassword: string) {
    const user = await this.prisma.adminUser.findUnique({ where: { resetToken: hashToken(token) } });
    if (!user || !user.resetTokenExpiry || user.resetTokenExpiry < new Date()) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await this.prisma.adminUser.update({
      where: { id: user.id },
      data: { passwordHash, resetToken: null, resetTokenExpiry: null, ...CLEAR_LOCKOUT },
    });
    await this.sessions.revokeAll(user.id);
    this.record('password_reset.completed', user.id);
    return { ok: true };
  }

  /** Swaps the password after checking the current one, and signs the account out everywhere. */
  async changePassword(adminId: string, currentPassword: string, newPassword: string) {
    const user = await this.prisma.adminUser.findUnique({ where: { id: adminId } });
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new BadRequestException('Current password is incorrect');
    }
    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await this.prisma.adminUser.update({ where: { id: adminId }, data: { passwordHash, mustChangePassword: false } });
    await this.sessions.revokeAll(adminId);
    this.record('password_change', adminId);
    return { ok: true };
  }

  // Invite: create the account with no usable password and email a one-time
  // link so the user sets their own password (they can also use Google sign-in).
  async inviteUser(dto: AdminInviteUserDto, actorId: string) {
    const existing = await this.prisma.adminUser.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already in use');

    const setup = setupLinkToken();
    const accessExpiresAt = dto.accessExpiresAt ? new Date(dto.accessExpiresAt) : null;
    const user = await this.prisma.adminUser.create({
      data: {
        email: dto.email,
        name: dto.name,
        passwordHash: await unusablePasswordHash(),
        role: dto.role ?? 'EDITOR',
        accessExpiresAt,
        mustChangePassword: false,
        ...setup.columns,
      },
    });
    void this.mail.sendAdminInvite(dto.email, this.resetLink(setup.raw), dto.name);
    this.record('user.invite', actorId, { entity: 'AdminUser', entityId: user.id, after: { email: user.email, role: user.role, accessExpiresAt } });
    return publicUser(user);
  }

  async listUsers() {
    const users = await this.prisma.adminUser.findMany({ orderBy: { createdAt: 'asc' } });
    return users.map(listedUser);
  }

  // Applies from the target's next request: the role is read from the account each time.
  async setUserRole(targetId: string, role: AdminRole, actorId: string) {
    if (targetId === actorId) throw new ForbiddenException('Ask another Super Admin to change your own role');
    const existing = await this.prisma.adminUser.findUnique({ where: { id: targetId } });
    if (!existing) throw new NotFoundException('User not found');
    const before = { role: existing.role };
    const user = await this.prisma.adminUser.update({ where: { id: targetId }, data: { role } });
    this.record('user.role.change', actorId, { entity: 'AdminUser', entityId: targetId, before, after: { role } });
    return listedUser(user);
  }

  // Recovery for a lost authenticator: clear the user's 2FA and sign them out
  // everywhere. They still need their password, then re-enroll at next sign-in.
  async resetUserMfa(targetId: string, actorId: string) {
    if (targetId === actorId) throw new ForbiddenException('Ask another Super Admin to reset your own two-factor');
    await this.prisma.adminUser.update({ where: { id: targetId }, data: { mfaEnabled: false, mfaSecret: null } });
    await this.sessions.revokeAll(targetId);
    this.record('user.mfa_reset', actorId, { entity: 'AdminUser', entityId: targetId });
    return { ok: true };
  }

  async setUserActive(targetId: string, active: boolean, actorId: string) {
    if (targetId === actorId) throw new ForbiddenException('Cannot deactivate your own account');
    const user = await this.prisma.adminUser.update({ where: { id: targetId }, data: { active } });
    this.record(active ? 'user.activated' : 'user.deactivated', actorId, { entityId: targetId });
    return { id: user.id, active: user.active };
  }
}
