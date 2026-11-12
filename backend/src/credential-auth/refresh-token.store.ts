import { addDays } from 'date-fns';
import { generateToken, hashToken } from '../common/crypto.util';
import { RequestMeta } from '../common/request-meta.decorator';

type OwnerKey = 'adminId' | 'agentId';

interface RefreshTokenRow {
  revokedAt: Date | null;
  expiresAt: Date;
  adminId?: string;
  agentId?: string;
}

/**
 * The part of a Prisma refresh-token delegate this store uses. The admin and
 * agent tables share their columns apart from the owner FK.
 */
export interface RefreshTokenDelegate {
  create(args: { data: Record<string, unknown> }): PromiseLike<unknown>;
  findUnique(args: { where: { tokenHash: string } }): PromiseLike<RefreshTokenRow | null>;
  update(args: { where: { tokenHash: string }; data: { revokedAt: Date } }): PromiseLike<unknown>;
  updateMany(args: { where: Record<string, unknown>; data: { revokedAt: Date } }): PromiseLike<unknown>;
}

interface RotateOutcome {
  valid: boolean;
  reuseDetected: boolean;
  ownerId?: string;
}

/**
 * Refresh-token mechanics (issue / rotate / revoke) for one owner table. Only
 * the hash of a token is ever stored.
 */
export class RefreshTokenStore {
  constructor(
    private readonly delegate: RefreshTokenDelegate,
    private readonly ownerKey: OwnerKey,
    private readonly lifetimeDays: number,
  ) {}

  /** Creates a new refresh token and returns the raw (un-hashed) value. */
  async issue(ownerId: string, meta: RequestMeta = {}): Promise<string> {
    const raw = generateToken();
    await this.delegate.create({
      data: {
        tokenHash: hashToken(raw),
        [this.ownerKey]: ownerId,
        expiresAt: addDays(new Date(), this.lifetimeDays),
        ip: meta.ip,
        userAgent: meta.userAgent,
      },
    });
    return raw;
  }

  /**
   * Rotates a refresh token: revokes the presented token and reports the owner.
   * If the token is expired or already revoked, all of that owner's active
   * tokens are revoked (reuse defense) and `valid: false` is returned.
   */
  async rotate(rawToken: string): Promise<RotateOutcome> {
    const tokenHash = hashToken(rawToken);
    const stored = await this.delegate.findUnique({ where: { tokenHash } });
    if (!stored) return { valid: false, reuseDetected: false };

    const ownerId = stored[this.ownerKey];
    if (stored.revokedAt || stored.expiresAt < new Date()) {
      if (ownerId) await this.revokeAll(ownerId);
      return { valid: false, reuseDetected: true, ownerId };
    }

    await this.delegate.update({ where: { tokenHash }, data: { revokedAt: new Date() } });
    return { valid: true, reuseDetected: false, ownerId };
  }

  /** Revokes a single token (logout). */
  async revoke(rawToken: string, ownerId: string): Promise<void> {
    await this.delegate.updateMany({
      where: { tokenHash: hashToken(rawToken), [this.ownerKey]: ownerId },
      data: { revokedAt: new Date() },
    });
  }

  /** Revokes every active token for an owner (password change/reset, reuse). */
  async revokeAll(ownerId: string): Promise<void> {
    await this.delegate.updateMany({
      where: { [this.ownerKey]: ownerId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
