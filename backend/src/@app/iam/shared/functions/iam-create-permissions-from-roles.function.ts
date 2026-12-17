import { IamRole } from '@api/graphql.js';
import { AccountPermissions } from '../iam-shared.types.js';

/**
 * Builds the `dPermissions` snapshot of an account from its roles. Every array is sorted, so the
 * same permissions in any order give the same snapshot: the write-only-if-changed test of the
 * token-issuance refresh then never rewrites a row for a pure reorder.
 *
 * @rule BR-IAM-ACCOUNT-007
 */
export const iamCreatePermissionsFromRoles = (roles: IamRole[]): AccountPermissions => {
  const accountPermissions: AccountPermissions = { all: [] };
  const allPermissions = new Set<string>();

  for (const role of roles) {
    const rolePermissions: string[] = [];
    for (const permission of role.permissions ?? []) {
      if (!permission) continue;
      rolePermissions.push(permission.name);
      allPermissions.add(permission.name);
    }
    accountPermissions[role.id] = rolePermissions.sort();
  }
  accountPermissions.all = [...allPermissions].sort();

  return accountPermissions;
};
