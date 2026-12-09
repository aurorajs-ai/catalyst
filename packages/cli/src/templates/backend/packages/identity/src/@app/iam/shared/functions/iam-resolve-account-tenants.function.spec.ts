import { iamResolveAccountTenants } from './iam-resolve-account-tenants.function.js';

const T_ROOT = '11111111-1111-4111-8111-111111111111';
const T_CHILD = '11111111-1111-4111-8111-111111111112';
const T_GRANDCHILD = '11111111-1111-4111-8111-111111111113';
const T_LEAF = '11111111-1111-4111-8111-111111111114';
const T_OTHER = '22222222-2222-4222-8222-222222222222';
const T_SELF = '33333333-3333-4333-8333-333333333333';
const T_CYCLE_A = '44444444-4444-4444-8444-444444444444';
const T_CYCLE_B = '44444444-4444-4444-8444-444444444445';

describe('iamResolveAccountTenants', () => {
  it('returns the direct ids unchanged and de-duplicated when the flag is false', () => {
    const tenants = [
      { id: T_ROOT, parentId: null },
      { id: T_CHILD, parentId: T_ROOT },
    ];

    const result = iamResolveAccountTenants([T_ROOT, T_ROOT], tenants, false);

    expect(result).toEqual([T_ROOT]);
  });

  it('adds every descendant, more than one level deep, when the flag is true', () => {
    const tenants = [
      { id: T_ROOT, parentId: null },
      { id: T_CHILD, parentId: T_ROOT },
      { id: T_GRANDCHILD, parentId: T_CHILD },
      { id: T_LEAF, parentId: T_GRANDCHILD },
      { id: T_OTHER, parentId: null },
    ];

    const result = iamResolveAccountTenants([T_ROOT], tenants, true);

    expect(new Set(result)).toEqual(new Set([T_ROOT, T_CHILD, T_GRANDCHILD, T_LEAF]));
    expect(result).not.toContain(T_OTHER);
  });

  it('returns only the direct ids when the flag is true but the tenant has no children', () => {
    const tenants = [
      { id: T_ROOT, parentId: null },
      { id: T_OTHER, parentId: null },
    ];

    const result = iamResolveAccountTenants([T_ROOT], tenants, true);

    expect(result).toEqual([T_ROOT]);
  });

  it('returns an empty result for an empty input, regardless of the flag', () => {
    const tenants = [{ id: T_ROOT, parentId: null }];

    expect(iamResolveAccountTenants([], tenants, true)).toEqual([]);
    expect(iamResolveAccountTenants([], tenants, false)).toEqual([]);
  });

  it('terminates on a self-parented tenant row instead of recursing forever', () => {
    const tenants = [{ id: T_SELF, parentId: T_SELF }];

    const result = iamResolveAccountTenants([T_SELF], tenants, true);

    expect(new Set(result)).toEqual(new Set([T_SELF]));
  });

  it('terminates on a mutually-parented cycle instead of recursing forever', () => {
    const tenants = [
      { id: T_CYCLE_A, parentId: T_CYCLE_B },
      { id: T_CYCLE_B, parentId: T_CYCLE_A },
    ];

    const result = iamResolveAccountTenants([T_CYCLE_A], tenants, true);

    expect(new Set(result)).toEqual(new Set([T_CYCLE_A, T_CYCLE_B]));
  });

  it('reads parentId a number of times proportional to the row count, not its square, on a large flat tree', () => {
    const rowCount = 3000;
    let parentIdReads = 0;
    const tenants = [
      { id: T_ROOT, parentId: null },
      ...Array.from({ length: rowCount }, (_, index) => {
        const row = { id: `flat-child-${index}` } as { id: string; parentId: string };
        Object.defineProperty(row, 'parentId', {
          enumerable: true,
          get() {
            parentIdReads += 1;
            return T_ROOT;
          },
        });
        return row;
      }),
    ];

    iamResolveAccountTenants([T_ROOT], tenants, true);

    // A per-row index built in one pass reads each row's parentId once; a walk that rescans
    // the whole list per queue entry reads it ~rowCount times per entry instead.
    expect(parentIdReads).toBeLessThan(rowCount * 5);
  });
});
