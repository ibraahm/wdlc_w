import { PrismaService } from '../prisma/prisma.service';
import { BranchStaffService, StaffRecord } from './branch-staff.service';

type Row = Record<string, unknown> & { id: string; email: string };

function setup(rows: Row[] = []) {
  const agentUser = {
    findUnique: async ({ where }: { where: { email: string } }) => rows.find((r) => r.email === where.email) ?? null,
    create: async ({ data }: { data: Omit<Row, 'id'> }) => {
      const row = { id: `u${rows.length + 1}`, ...data } as Row;
      rows.push(row);
      return row;
    },
    update: async ({ where, data }: { where: { id: string }; data: Partial<Row> }) =>
      Object.assign(rows.find((r) => r.id === where.id)!, data),
    updateMany: async ({ where, data }: { where: { branchCode: string }; data: Partial<Row> }) => {
      rows.filter((r) => r.branchCode === where.branchCode).forEach((r) => Object.assign(r, data));
    },
  };
  return { service: new BranchStaffService({ agentUser } as unknown as PrismaService), rows };
}

const teller: StaffRecord = {
  email: 'amina@example.com',
  firstName: 'Amina',
  lastName: 'Yusuf',
  phone: null,
  branchCode: 'ga001',
  role: 'TELLER',
  existingRecordTakesRole: true,
};

describe('BranchStaffService', () => {
  it('records a new person as active staff of the branch, with nothing they could sign in with', async () => {
    const { service, rows } = setup();

    const { created } = await service.record(teller);

    expect(created).toBe(true);
    expect(rows[0]).toMatchObject({ email: teller.email, branchCode: 'ga001', role: 'TELLER', status: 'ACTIVE', active: true });
    expect(rows[0]).not.toHaveProperty('resetToken');
    expect(rows[0]).not.toHaveProperty('resetTokenExpiry');
    expect(rows[0].passwordHash).not.toMatch(/^\$2/);
  });

  it('moves a person already on the roster to the branch instead of recording them twice', async () => {
    const { service, rows } = setup([{ id: 'u1', email: teller.email, branchCode: 'ga002', role: 'PRINCIPAL', active: false }]);

    const { created } = await service.record({ ...teller, existingRecordTakesRole: false });

    expect(created).toBe(false);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ branchCode: 'ga001', role: 'PRINCIPAL', active: true });
  });

  it('marks only the given branch inactive', async () => {
    const { service, rows } = setup([
      { id: 'u1', email: 'a@example.com', branchCode: 'ga001', active: true },
      { id: 'u2', email: 'b@example.com', branchCode: 'ga002', active: true },
    ]);

    await service.markBranchInactive('ga001');

    expect(rows.map((r) => r.active)).toEqual([false, true]);
  });
});
