import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AdminUser } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { addHours } from 'date-fns';
import { PrismaService } from '../prisma/prisma.service';
import { AppConfig } from '../config/app-config';
import { AuditService } from '../audit/audit.service';
import { MailService } from '../common/mail.service';
import { RequestMeta } from '../common/request-meta.decorator';
import { generateToken, hashToken } from '../common/crypto.util';
import { generateBase32Secret, verifyTotp, otpauthUrl } from './totp.util';
import { isLocked, nextFailedAttempt, CLEAR_LOCKOUT } from '../common/lockout.util';
import {
  BCRYPT_ROUNDS,
  ADMIN_AT_EXPIRES,
  ADMIN_RT_DAYS,
  JWT_ISSUER,
  JWT_AUDIENCE_ADMIN,
  JWT_AUDIENCE_ADMIN_MFA,
  ADMIN_MFA_TICKET_EXPIRES,
  SETUP_LINK_HOURS,
} from '../common/security.constants';
import { ACCOUNT_LOCKED_MESSAGE, CredentialAuthService } from '../credential-auth/credential-auth.service';
import { RefreshTokenStore } from '../credential-auth/refresh-token.store';
import { AdminInviteUserDto } from './dto/admin-auth.dto';

// 'mfa' = enrolled, must enter a code; 'enroll' = 2FA is mandatory but not yet set up.
type MfaStage = 'mfa' | 'enroll';
type MfaStepUp = { mfaRequired: true; ticket: string } | { mfaSetupRequired: true; ticket: string };

const ACCOUNT_INACTIVE_MESSAGE = 'Account is not active - contact support';

const publicUser = (u: AdminUser) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: u.role,
  mustChangePassword: !!u.mustChangePassword,
  regionalOfficeId: u.regionalOfficeId ?? null,
});

@Injectable()
export class AdminAuthService extends CredentialAuthService<AdminUser> {
  constructor(
    private prisma: PrismaService,
    jwt: JwtService,
    audit: AuditService,
    mail: MailService,
    private config: AppConfig,
  ) {
    super(jwt, audit, mail, {
      name: 'admin',
      accounts: prisma.adminUser,
      sessions: new RefreshTokenStore(prisma.adminRefreshToken, 'adminId', ADMIN_RT_DAYS),
      accessToken: { secret: config.adminJwtSecret, expiresIn: ADMIN_AT_EXPIRES, audience: JWT_AUDIENCE_ADMIN },
      googleClientId: config.adminGoogleClientId,
      noGoogleAccountMessage: 'No admin account is linked to this Google email.',
      accountEntity: 'AdminUser',
    });
  }

  protected claims(user: AdminUser) {
    return { role: user.role };
  }

  protected present(user: AdminUser) {
    return { user: publicUser(user) };
  }

  protected async onSignInRefused(user: AdminUser, reason: 'BAD_PASSWORD' | 'LOCKED', meta: RequestMeta) {
    this.record(reason === 'LOCKED' ? 'login.locked' : 'login.failed', user.id, meta);
  }

  // Two-factor is mandatory for every admin, so a correct password never yields
  // a session on its own - only a ticket for the code (or enrollment) step.
  async login(email: string, password: string, meta: RequestMeta): Promise<MfaStepUp> {
    const user = await this.checkCredentials(email, password, meta);
    if (!user.active) {
      this.record('login.inactive', user.id, meta);
      throw new UnauthorizedException(ACCOUNT_INACTIVE_MESSAGE);
    }
    return this.stepUp(user, meta);
  }

  // Google replaces the password, not the second factor.
  async loginWithGoogle(credential: string, meta: RequestMeta): Promise<MfaStepUp> {
    const user = await this.accountForGoogle(credential, meta);
    if (isLocked(user.lockedUntil)) throw new UnauthorizedException(ACCOUNT_LOCKED_MESSAGE);
    if (!user.active) throw new UnauthorizedException(ACCOUNT_INACTIVE_MESSAGE);

    this.record('login.google.verified', user.id, meta);
    return this.stepUp(user, meta);
  }

  async mfaStatus(adminId: string) {
    const user = await this.prisma.adminUser.findUnique({ where: { id: adminId }, select: { mfaEnabled: true } });
    return { enabled: !!user?.mfaEnabled };
  }

  private async stepUp(user: AdminUser, meta: RequestMeta): Promise<MfaStepUp> {
    const stage: MfaStage = user.mfaEnabled ? 'mfa' : 'enroll';
    const ticket = await this.jwt.signAsync(
      { sub: user.id, stage },
      { expiresIn: ADMIN_MFA_TICKET_EXPIRES, secret: this.config.adminJwtSecret, issuer: JWT_ISSUER, audience: JWT_AUDIENCE_ADMIN_MFA },
    );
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
      payload = await this.jwt.verifyAsync(ticket, { secret: this.config.adminJwtSecret, issuer: JWT_ISSUER, audience: JWT_AUDIENCE_ADMIN_MFA });
    } catch {
      throw new UnauthorizedException('Your sign-in session expired. Please sign in again.');
    }
    if (payload.stage !== stage || !payload.sub) throw new UnauthorizedException('Please sign in again.');
    const user = await this.prisma.adminUser.findUnique({ where: { id: payload.sub } });
    if (!user || !user.active) throw new UnauthorizedException(ACCOUNT_INACTIVE_MESSAGE);
    if (isLocked(user.lockedUntil)) throw new UnauthorizedException(ACCOUNT_LOCKED_MESSAGE);
    if (user.mfaEnabled !== (stage === 'mfa')) throw new UnauthorizedException('Please sign in again.');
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
    return { ...(await this.issueTokens(user, meta)), ...this.present(user) };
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

  async changePassword(adminId: string, currentPassword: string, newPassword: string) {
    await this.replacePassword(adminId, currentPassword, newPassword);
    return { ok: true };
  }

  // Invite: create the account with no usable password and email a one-time
  // link so the user sets their own password (they can also use Google sign-in).
  async inviteUser(dto: AdminInviteUserDto, actorId: string) {
    const existing = await this.prisma.adminUser.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already in use');

    const passwordHash = await bcrypt.hash(generateToken(32), BCRYPT_ROUNDS); // unusable until set
    const raw = generateToken(32);
    // Only a regional officer is tied to an office.
    const regionalOfficeId = dto.role === 'REGIONAL_OFFICER' ? (dto.regionalOfficeId ?? null) : null;
    const accessExpiresAt = dto.accessExpiresAt ? new Date(dto.accessExpiresAt) : null;
    const user = await this.prisma.adminUser.create({
      data: {
        email: dto.email,
        name: dto.name,
        passwordHash,
        role: dto.role ?? 'EDITOR',
        regionalOfficeId,
        accessExpiresAt,
        mustChangePassword: false,
        resetToken: hashToken(raw),
        resetTokenExpiry: addHours(new Date(), SETUP_LINK_HOURS),
      },
    });
    void this.mail.sendAdminInvite(dto.email, raw, dto.name);
    this.record('user.invite', actorId, { entity: 'AdminUser', entityId: user.id, after: { email: user.email, role: user.role, accessExpiresAt } });
    return publicUser(user);
  }

  async listUsers() {
    return this.prisma.adminUser.findMany({
      select: { id: true, email: true, name: true, role: true, active: true, regionalOfficeId: true, lastLoginAt: true, failedAttempts: true, lockedUntil: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  // Recovery for a lost authenticator: clear the user's 2FA and sign them out
  // everywhere. They still need their password, then re-enroll at next sign-in.
  async resetUserMfa(targetId: string, actorId: string) {
    if (targetId === actorId) throw new ForbiddenException('Ask another Super Admin to reset your own two-factor');
    await this.prisma.adminUser.update({ where: { id: targetId }, data: { mfaEnabled: false, mfaSecret: null } });
    await this.realm.sessions.revokeAll(targetId);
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
