import { iamResolveAccountAncestorTenants } from './iam-resolve-account-ancestor-tenants.function.js';

const R = '11111111-1111-4111-8111-111111111111';
const P = '11111111-1111-4111-8111-111111111112';
const C = '11111111-1111-4111-8111-111111111113';
const C2 = '11111111-1111-4111-8111-111111111114';
const Q = '22222222-2222-4222-8222-222222222221';
const D = '22222222-2222-4222-8222-222222222222';
const SELF = '33333333-3333-4333-8333-333333333333';
const CYCLE_A = '44444444-4444-4444-8444-444444444444';
const CYCLE_B = '44444444-4444-4444-8444-444444444445';
const DANGLING_PARENT = '55555555-5555-4555-8555-555555555555';
const DANGLING_CHILD = '55555555-5555-4555-8555-555555555556';

const tree = [
  { id: R, parentId: null },
  { id: P, parentId: R },
  { id: C, parentId: P },
  { id: C2, parentId: P },
  { id: Q, parentId: null },
  { id: D, parentId: Q },
];

const sorted = (ids: string[]) => [...ids].sort();

describe('iamResolveAccountAncestorTenants', () => {
  it.each([
    {
      name: 'collects the chain up to the root',
      direct: [C],
      rows: tree,
      expected: [P, R],
    },
    {
      name: 'lists an ancestor shared by several direct tenants once',
      direct: [C, C2],
      rows: tree,
      expected: [P, R],
    },
    {
      name: 'excludes a direct tenant even when it is the ancestor of another direct tenant',
      direct: [P, C],
      rows: tree,
      expected: [R],
    },
    {
      name: 'unions the ancestors of tenants in different branches',
      direct: [C, D],
      rows: tree,
      expected: [P, R, Q],
    },
    {
      name: 'returns nothing for a root tenant',
      direct: [R],
      rows: tree,
      expected: [],
    },
    {
      name: 'returns nothing without direct tenants',
      direct: [],
      rows: tree,
      expected: [],
    },
    {
      name: 'terminates on a self-parented tenant',
      direct: [SELF],
      rows: [{ id: SELF, parentId: SELF }],
      expected: [],
    },
    {
      name: 'terminates on a two-tenant cycle and returns the other member',
      direct: [CYCLE_A],
      rows: [
        { id: CYCLE_A, parentId: CYCLE_B },
        { id: CYCLE_B, parentId: CYCLE_A },
      ],
      expected: [CYCLE_B],
    },
    {
      name: 'ends the branch at a parent that names no tenant row, without listing it',
      direct: [DANGLING_CHILD],
      rows: [{ id: DANGLING_CHILD, parentId: DANGLING_PARENT }],
      expected: [],
    },
    {
      name: 'ignores a direct tenant that is missing from the rows',
      direct: [DANGLING_CHILD],
      rows: tree,
      expected: [],
    },
  ])('$name', ({ direct, rows, expected }) => {
    expect(sorted(iamResolveAccountAncestorTenants(direct, rows))).toEqual(sorted(expected));
  });
});
