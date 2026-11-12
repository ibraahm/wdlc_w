import { DDService } from './dd.service';

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY);
const daysAhead = (n: number) => new Date(Date.now() + n * DAY);

function setup(docs: object[], files: object[]) {
  const updateMany = jest.fn((args: { where: { id: { in: string[] } } }) => ({ args }));
  const prisma = {
    agentDocument: { findMany: jest.fn().mockResolvedValue(docs), updateMany },
    agentDDFile: { findMany: jest.fn().mockResolvedValue(files) },
    $transaction: jest.fn(async (ops: { args: { where: { id: { in: string[] } } } }[]) =>
      ops.map((op) => ({ count: op.args.where.id.in.length })),
    ),
  };
  const service = new DDService(prisma as never, {} as never, {} as never, {} as never, {} as never, {} as never);
  return { service, prisma, updateMany };
}

describe('DDService.recomputeAllStatuses', () => {
  it('groups changes into one guarded updateMany per old→new transition', async () => {
    const { service, updateMany, prisma } = setup(
      [
        // r1 is expiry-based: a past expiry flips OK → EXPIRED.
        { id: 'a', ddFileId: 'f1', code: 'r1', present: true, expiry: daysAgo(5), status: 'OK' },
        { id: 'b', ddFileId: 'f2', code: 'r1', present: true, expiry: daysAgo(40), status: 'OK' },
        // Not present any more: OK → MISSING.
        { id: 'c', ddFileId: 'f1', code: 'r5', present: false, expiry: null, status: 'OK' },
        // Unchanged: far-future expiry stays OK.
        { id: 'd', ddFileId: 'f1', code: 'r1', present: true, expiry: daysAhead(365), status: 'OK' },
      ],
      [{ id: 'f1', riskRating: 'LOW' }, { id: 'f2', riskRating: 'LOW' }],
    );

    const result = await service.recomputeAllStatuses();

    expect(result).toEqual({ scanned: 4, changed: 3 });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(updateMany).toHaveBeenCalledTimes(2);
    expect(updateMany).toHaveBeenCalledWith({ where: { id: { in: ['a', 'b'] }, status: 'OK' }, data: { status: 'EXPIRED' } });
    expect(updateMany).toHaveBeenCalledWith({ where: { id: { in: ['c'] }, status: 'OK' }, data: { status: 'MISSING' } });
  });

  it('applies the risk-based recheck cadence from each file', async () => {
    // r16 (onsite review) rechecks every 3 months for HIGH risk, 12 for LOW.
    const received = daysAgo(120);
    const { service, updateMany } = setup(
      [
        { id: 'high', ddFileId: 'fh', code: 'r16', present: true, expiry: received, status: 'OK' },
        { id: 'low', ddFileId: 'fl', code: 'r16', present: true, expiry: received, status: 'OK' },
      ],
      [{ id: 'fh', riskRating: 'HIGH' }, { id: 'fl', riskRating: 'LOW' }],
    );

    const result = await service.recomputeAllStatuses();

    expect(result.changed).toBe(1);
    expect(updateMany).toHaveBeenCalledWith({ where: { id: { in: ['high'] }, status: 'OK' }, data: { status: 'EXPIRED' } });
  });

  it('writes nothing when no status changes', async () => {
    const { service, updateMany } = setup(
      [{ id: 'd', ddFileId: 'f1', code: 'r1', present: true, expiry: daysAhead(365), status: 'OK' }],
      [{ id: 'f1', riskRating: 'LOW' }],
    );

    expect(await service.recomputeAllStatuses()).toEqual({ scanned: 1, changed: 0 });
    expect(updateMany).not.toHaveBeenCalled();
  });

  it('splits a large transition into chunks of 1000 ids', async () => {
    const docs = Array.from({ length: 2500 }, (_, i) => ({
      id: `d${i}`, ddFileId: 'f1', code: 'r1', present: true, expiry: daysAgo(5), status: 'OK',
    }));
    const { service, updateMany, prisma } = setup(docs, [{ id: 'f1', riskRating: 'LOW' }]);

    expect(await service.recomputeAllStatuses()).toEqual({ scanned: 2500, changed: 2500 });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(updateMany.mock.calls.map(([a]) => a.where.id.in.length)).toEqual([1000, 1000, 500]);
  });

  it('counts only rows the guard actually matched', async () => {
    const { service, prisma } = setup(
      [{ id: 'a', ddFileId: 'f1', code: 'r1', present: true, expiry: daysAgo(5), status: 'OK' }],
      [{ id: 'f1', riskRating: 'LOW' }],
    );
    // Simulate an admin editing the row mid-run so the status guard misses it.
    prisma.$transaction.mockResolvedValueOnce([{ count: 0 }]);

    expect(await service.recomputeAllStatuses()).toEqual({ scanned: 1, changed: 0 });
  });
});
