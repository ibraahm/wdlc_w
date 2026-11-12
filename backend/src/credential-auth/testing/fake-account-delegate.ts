type Row = Record<string, any>;

/**
 * In-memory stand-in for a Prisma account delegate (adminUser / agentUser),
 * supporting the lookups the auth services make. `rows` is exposed so specs
 * can assert on the resulting account state.
 */
export function fakeAccountDelegate<T extends { id: string }>(initial: T[] = []) {
  const rows: Row[] = initial.map((r) => ({ ...r }));
  const find = (where: Row) =>
    rows.find((row) =>
      Object.entries(where).every(([key, want]) =>
        want && typeof want === 'object' && 'equals' in want
          ? String(row[key]).toLowerCase() === String(want.equals).toLowerCase()
          : row[key] === want,
      ),
    );
  return {
    rows,
    row: (id: string) => rows.find((r) => r.id === id) as T & Row,
    async findFirst({ where }: { where: Row }) {
      return (find(where) as T) ?? null;
    },
    async findUnique({ where }: { where: Row }) {
      return (find(where) as T) ?? null;
    },
    async update({ where, data }: { where: Row; data: Row }) {
      const row = find(where);
      if (!row) throw new Error('Record to update not found');
      Object.assign(row, data);
      return row as T;
    },
    async create({ data }: { data: Row }) {
      const row = { id: `id-${rows.length + 1}`, ...data };
      rows.push(row);
      return row as unknown as T;
    },
    async findMany() {
      return rows as T[];
    },
  };
}
