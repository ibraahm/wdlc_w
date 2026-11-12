import { RegionScope } from './region-scope';

describe('RegionScope', () => {
  it('unrestricted: allows everything and adds no filters', async () => {
    const scope = RegionScope.unrestricted();

    expect(scope.allows('office-1')).toBe(true);
    expect(scope.allows(null)).toBe(true);
    expect(scope.officeWhere()).toEqual({});
    expect(scope.stateWhere('businessState')).toEqual({});
    expect(await scope.branchCodes()).toBeNull();
    expect(await scope.branchWhere()).toEqual({});
  });

  it('an office: limits to its files, states and branches', async () => {
    const load = jest.fn(async () => ['aaa111', 'bbb222']);
    const scope = RegionScope.forOffice('office-1', ['FL', 'GA'], load);

    expect(scope.allows('office-1')).toBe(true);
    expect(scope.allows('office-2')).toBe(false);
    expect(scope.allows(null)).toBe(false);
    expect(scope.officeWhere()).toEqual({ regionalOfficeId: 'office-1' });
    expect(scope.stateWhere('businessState')).toEqual({ businessState: { in: ['FL', 'GA'] } });
    expect(await scope.branchWhere()).toEqual({ branchCode: { in: ['aaa111', 'bbb222'] } });
    await scope.branchCodes();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('an officer without an office: sees nothing, including office-less records', async () => {
    const scope = RegionScope.forOffice(null, [], async () => ['never']);

    expect(scope.allows(null)).toBe(false);
    expect(scope.allows('office-1')).toBe(false);
    expect(scope.officeWhere()).toEqual({ regionalOfficeId: { in: [] } });
    expect(scope.stateWhere('businessState')).toEqual({ businessState: { in: [] } });
    expect(await scope.branchWhere()).toEqual({ branchCode: { in: [] } });
  });
});
