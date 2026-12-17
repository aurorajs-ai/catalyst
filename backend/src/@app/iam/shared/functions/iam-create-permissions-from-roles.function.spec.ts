import type { IamRole } from '@api/graphql.js';
import { iamCreatePermissionsFromRoles } from './iam-create-permissions-from-roles.function.js';

const role = (id: string, names: string[]) =>
  ({ id, permissions: names.map((name) => ({ id: `p-${name}`, name })) }) as unknown as IamRole;

describe('iamCreatePermissionsFromRoles', () => {
  it('sorts `all` and every role array, whatever order the permissions arrive in', () => {
    const snapshot = iamCreatePermissionsFromRoles([
      role('r2', ['b', 'a']),
      role('r1', ['c', 'a']),
    ]);

    expect(snapshot).toEqual({ all: ['a', 'b', 'c'], r1: ['a', 'c'], r2: ['a', 'b'] });
  });

  it('gives the same snapshot for the same set in any order', () => {
    const forward = iamCreatePermissionsFromRoles([role('r1', ['a', 'b']), role('r2', ['c'])]);
    const shuffled = iamCreatePermissionsFromRoles([role('r2', ['c']), role('r1', ['b', 'a'])]);

    expect(shuffled).toEqual(forward);
  });

  it('keeps an empty `all` for no roles and an empty array for a role with no permissions', () => {
    expect(iamCreatePermissionsFromRoles([])).toEqual({ all: [] });
    expect(iamCreatePermissionsFromRoles([role('r1', [])])).toEqual({ all: [], r1: [] });
  });
});
