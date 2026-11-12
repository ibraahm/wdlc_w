import { RefreshTokenDelegate } from '../refresh-token.store';

type Row = Record<string, any>;

/**
 * In-memory stand-in for a Prisma refresh-token delegate. `rows` is exposed so
 * specs can assert on what ended up stored and revoked.
 */
export function fakeRefreshTokenDelegate(): RefreshTokenDelegate & { rows: Row[] } {
  const rows: Row[] = [];
  const matches = (row: Row, where: Row) => Object.keys(where).every((k) => row[k] === where[k]);
  return {
    rows,
    async create({ data }) {
      // Prisma defaults the nullable revokedAt column to null on insert.
      const row = { revokedAt: null, ...data };
      rows.push(row);
      return row;
    },
    async findUnique({ where }) {
      return (rows.find((r) => r.tokenHash === where.tokenHash) as never) ?? null;
    },
    async update({ where, data }) {
      const row = rows.find((r) => r.tokenHash === where.tokenHash);
      if (row) Object.assign(row, data);
      return row;
    },
    async updateMany({ where, data }) {
      const hit = rows.filter((r) => matches(r, where));
      hit.forEach((r) => Object.assign(r, data));
      return { count: hit.length };
    },
  };
}
