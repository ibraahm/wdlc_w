import { RefreshTokenStore } from './refresh-token.store';
import { fakeRefreshTokenDelegate } from './testing/fake-refresh-token-delegate';
import { hashToken } from '../common/crypto.util';

const OWNER_ID = 'admin-1';

function setup(lifetimeDays = 30) {
  const delegate = fakeRefreshTokenDelegate();
  return { delegate, store: new RefreshTokenStore(delegate, 'adminId', lifetimeDays) };
}

describe('RefreshTokenStore', () => {
  describe('issue', () => {
    it('stores the hashed token, never the raw value, and returns the raw token', async () => {
      const { delegate, store } = setup();
      const raw = await store.issue(OWNER_ID, { ip: '1.2.3.4', userAgent: 'ua' });

      expect(raw).toEqual(expect.any(String));
      expect(delegate.rows).toHaveLength(1);
      expect(delegate.rows[0].tokenHash).toBe(hashToken(raw));
      expect(delegate.rows[0].tokenHash).not.toBe(raw);
      expect(delegate.rows[0].adminId).toBe(OWNER_ID);
      expect(delegate.rows[0].ip).toBe('1.2.3.4');
    });
  });

  describe('rotate', () => {
    it('returns valid + owner and revokes the presented token when active', async () => {
      const { delegate, store } = setup();
      const raw = await store.issue(OWNER_ID);

      const outcome = await store.rotate(raw);

      expect(outcome).toEqual({ valid: true, reuseDetected: false, ownerId: OWNER_ID });
      expect(delegate.rows[0].revokedAt).toBeInstanceOf(Date);
    });

    it('returns invalid without reuse when the token is unknown', async () => {
      const { store } = setup();

      expect(await store.rotate('never-issued')).toEqual({ valid: false, reuseDetected: false });
    });

    it('detects reuse and revokes ALL active owner tokens when an already-revoked token is presented', async () => {
      const { delegate, store } = setup();
      const raw = await store.issue(OWNER_ID);
      const raw2 = await store.issue(OWNER_ID);
      await store.rotate(raw);

      const outcome = await store.rotate(raw);

      expect(outcome).toEqual({ valid: false, reuseDetected: true, ownerId: OWNER_ID });
      const raw2Row = delegate.rows.find((r) => r.tokenHash === hashToken(raw2));
      expect(raw2Row?.revokedAt).toBeInstanceOf(Date);
    });

    it('detects reuse and revokes all owner tokens when an expired token is presented', async () => {
      const { delegate, store } = setup(-1);
      const raw = await store.issue(OWNER_ID);

      const outcome = await store.rotate(raw);

      expect(outcome).toEqual({ valid: false, reuseDetected: true, ownerId: OWNER_ID });
      expect(delegate.rows[0].revokedAt).toBeInstanceOf(Date);
    });
  });

  describe('revoke', () => {
    it('revokes only the matching token, and only for its owner', async () => {
      const { delegate, store } = setup();
      const raw = await store.issue(OWNER_ID);
      const other = await store.issue(OWNER_ID);

      await store.revoke(raw, 'someone-else');
      expect(delegate.rows.every((r) => r.revokedAt === null)).toBe(true);

      await store.revoke(raw, OWNER_ID);
      expect(delegate.rows.find((r) => r.tokenHash === hashToken(raw))?.revokedAt).toBeInstanceOf(Date);
      expect(delegate.rows.find((r) => r.tokenHash === hashToken(other))?.revokedAt).toBeNull();
    });
  });

  describe('revokeAll', () => {
    it('revokes every active token for the owner and nobody else', async () => {
      const { delegate, store } = setup();
      await store.issue(OWNER_ID);
      await store.issue(OWNER_ID);
      await store.issue('admin-2');

      await store.revokeAll(OWNER_ID);

      expect(delegate.rows.filter((r) => r.adminId === OWNER_ID).every((r) => r.revokedAt instanceof Date)).toBe(true);
      expect(delegate.rows.find((r) => r.adminId === 'admin-2')?.revokedAt).toBeNull();
    });
  });
});
