import { BadRequestException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { addMinutes } from 'date-fns';
import { AuditEntry, AuditService } from '../audit/audit.service';
import { generateToken, hashToken } from '../common/crypto.util';
import { CLEAR_LOCKOUT, isLocked, nextFailedAttempt } from '../common/lockout.util';
import { MailService } from '../common/mail.service';
import { verifyPassword } from '../common/password.util';
import { RequestMeta } from '../common/request-meta.decorator';
import { BCRYPT_ROUNDS, JWT_ISSUER, PASSWORD_RESET_MINUTES } from '../common/security.constants';
import { verifiedGoogleEmail } from './google-identity';
import { RefreshTokenStore } from './refresh-token.store';

/** The columns both account tables (AdminUser, AgentUser) have in common. */
export interface Account {
  id: string;
  email: string;
  passwordHash: string;
  active: boolean;
  failedAttempts: number;
  lockedUntil: Date | null;
  resetTokenExpiry: Date | null;
}

/** The part of a Prisma account delegate the shared flows use. */
export interface AccountDelegate<U extends Account> {
  findFirst(args: { where: Record<string, unknown> }): PromiseLike<U | null>;
  findUnique(args: { where: any }): PromiseLike<U | null>;
  update(args: { where: { id: string }; data: Record<string, unknown> }): PromiseLike<U>;
}

/** Everything that tells one sign-in audience (admins, agents) from the other. */
export interface AuthRealm<U extends Account> {
  /** The `portal` claim, the prefix of audit actions, and which audit column names the actor. */
  name: 'admin' | 'agent';
  accounts: AccountDelegate<U>;
  sessions: RefreshTokenStore;
  accessToken: { secret: string; expiresIn: string; audience: string };
  /** Empty when Google sign-in is off for this audience. */
  googleClientId: string;
  /** Shown when a verified Google email has no account here. */
  noGoogleAccountMessage: string;
  /** Prisma model name, recorded on audit entries that have no actor. */
  accountEntity: string;
}

export const ACCOUNT_LOCKED_MESSAGE = 'Account temporarily locked - try again later';

/**
 * The sign-in mechanics admins and agents share: password check with lockout,
 * Google identity, access/refresh tokens, and forgot / reset / change password.
 * Each audience supplies its realm and layers its own rules on top (admins: a
 * mandatory second factor; agents: email verification and suspension).
 */
export abstract class CredentialAuthService<U extends Account> {
  protected constructor(
    protected readonly jwt: JwtService,
    protected readonly audit: AuditService,
    protected readonly mail: MailService,
    protected readonly realm: AuthRealm<U>,
  ) {}

  /** Extra access-token claims for this audience. */
  protected abstract claims(user: U): Record<string, unknown>;
  /** The account as returned to its owner next to fresh tokens, e.g. `{ user: ... }`. */
  protected abstract present(user: U): Record<string, unknown>;
  /** Called before a password sign-in is refused for a known account. */
  protected abstract onSignInRefused(user: U, reason: 'BAD_PASSWORD' | 'LOCKED', meta: RequestMeta): Promise<void>;
  /** Extra columns to set when an emailed reset link is completed. */
  protected readonly onResetAlsoSet: Record<string, unknown> = {};

  protected record(action: string, userId: string | undefined, extra: Partial<AuditEntry> = {}): void {
    const actor = userId ? (this.realm.name === 'admin' ? { adminId: userId } : { agentId: userId }) : {};
    this.audit.log({ action: `${this.realm.name}.${action}`, ...actor, ...extra });
  }

  /**
   * Resolves an email + password to its account, or throws. Unknown emails and
   * wrong passwords are indistinguishable to the caller; the lockout is only
   * revealed to someone who has the right password.
   */
  protected async checkCredentials(email: string, password: string, meta: RequestMeta): Promise<U> {
    // Matched case-insensitively (and trimmed) so a different-case address than
    // the one on file doesn't read as wrong credentials.
    const user = await this.realm.accounts.findFirst({ where: { email: { equals: email.trim(), mode: 'insensitive' } } });

    // Always verify the password (dummy compare when the account is missing) so
    // neither the response nor its timing reveals whether the email exists.
    const passwordValid = await verifyPassword(password, user?.passwordHash);

    if (!user || !passwordValid) {
      if (user) {
        await this.realm.accounts.update({ where: { id: user.id }, data: nextFailedAttempt(user.failedAttempts) });
        await this.onSignInRefused(user, 'BAD_PASSWORD', meta);
      }
      throw new UnauthorizedException('Invalid credentials');
    }

    if (isLocked(user.lockedUntil)) {
      await this.onSignInRefused(user, 'LOCKED', meta);
      throw new UnauthorizedException(ACCOUNT_LOCKED_MESSAGE);
    }
    return user;
  }

  /** Resolves a Google ID token to the existing account with that verified email, or throws. */
  protected async accountForGoogle(credential: string, meta: RequestMeta): Promise<U> {
    const email = await verifiedGoogleEmail(this.realm.googleClientId, credential);
    const user = await this.realm.accounts.findUnique({ where: { email } });
    if (!user) {
      this.record('login.google.no_account', undefined, {
        entity: this.realm.accountEntity,
        after: { email },
        ip: meta.ip,
        userAgent: meta.userAgent,
      });
      throw new ForbiddenException(this.realm.noGoogleAccountMessage);
    }
    return user;
  }

  protected async issueTokens(user: U, meta: RequestMeta) {
    const { secret, expiresIn, audience } = this.realm.accessToken;
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, ...this.claims(user), portal: this.realm.name },
      { expiresIn, secret, issuer: JWT_ISSUER, audience },
    );
    const refreshToken = await this.realm.sessions.issue(user.id, meta);
    return { accessToken, refreshToken };
  }

  async refresh(rawToken: string, meta: RequestMeta) {
    const outcome = await this.realm.sessions.rotate(rawToken);
    if (!outcome.valid || !outcome.ownerId) {
      if (outcome.reuseDetected) this.record('token.reuse_detected', outcome.ownerId, { ip: meta.ip });
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const user = await this.realm.accounts.findUnique({ where: { id: outcome.ownerId } });
    if (!user || !user.active) throw new UnauthorizedException('Account inactive');
    return { ...(await this.issueTokens(user, meta)), ...this.present(user) };
  }

  async logout(rawToken: string, userId: string) {
    await this.realm.sessions.revoke(rawToken, userId);
    this.record('logout', userId);
    return { ok: true };
  }

  /** Always answers `{ ok: true }` so the response never reveals whether the account exists. */
  async forgotPassword(email: string) {
    const user = await this.realm.accounts.findUnique({ where: { email } });
    if (!user || !user.active) return { ok: true };

    const raw = generateToken(32);
    await this.realm.accounts.update({
      where: { id: user.id },
      data: { resetToken: hashToken(raw), resetTokenExpiry: addMinutes(new Date(), PASSWORD_RESET_MINUTES) },
    });
    void this.mail.sendPasswordReset(email, raw, this.realm.name);
    this.record('password_reset.requested', user.id);
    return { ok: true };
  }

  async resetPassword(token: string, newPassword: string) {
    const user = await this.realm.accounts.findUnique({ where: { resetToken: hashToken(token) } });
    if (!user || !user.resetTokenExpiry || user.resetTokenExpiry < new Date()) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await this.realm.accounts.update({
      where: { id: user.id },
      data: { passwordHash, ...this.onResetAlsoSet, resetToken: null, resetTokenExpiry: null, ...CLEAR_LOCKOUT },
    });
    await this.realm.sessions.revokeAll(user.id);
    this.record('password_reset.completed', user.id);
    return { ok: true };
  }

  /** Swaps the password after checking the current one, and signs the account out everywhere. */
  protected async replacePassword(userId: string, currentPassword: string, newPassword: string): Promise<U> {
    const user = await this.realm.accounts.findUnique({ where: { id: userId } });
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new BadRequestException('Current password is incorrect');
    }
    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    const updated = await this.realm.accounts.update({
      where: { id: userId },
      data: { passwordHash, mustChangePassword: false },
    });
    await this.realm.sessions.revokeAll(userId);
    this.record('password_change', userId);
    return updated;
  }
}
