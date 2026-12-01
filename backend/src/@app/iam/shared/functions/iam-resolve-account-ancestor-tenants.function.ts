import type { IamTenantTreeRow } from './iam-resolve-account-tenants.function.js';

/**
 * Resolves the tenant ids an account's `dAncestorTenants` snapshot should carry: every
 * ancestor (parent, grandparent, up to the root) of the account's DIRECT tenants, without
 * duplicates and without the direct tenants themselves. Independent of `hasAddChildTenants`.
 *
 * The walk runs in memory over the rows with ONE visited set shared across all direct
 * tenants, so a self-parented tenant or a `parentId` cycle ends the walk instead of looping,
 * and an ancestor shared by several direct tenants is walked once. A `parentId` that names no
 * row ends its branch and is not listed: only ancestors that exist are returned.
 *
 * Not an authorization boundary: it only decides which shared table views an account sees.
 * Tenant-scoped data keeps reading `dTenants`.
 *
 * @rule BR-IAM-ACCOUNT-015
 */
export const iamResolveAccountAncestorTenants = (
  directTenantIds: string[],
  tenants: IamTenantTreeRow[],
): string[] => {
  const parentIdById = new Map<string, string | null | undefined>();
  for (const tenant of tenants) parentIdById.set(tenant.id, tenant.parentId);

  const direct = new Set(directTenantIds);
  const visited = new Set<string>();
  const ancestors = new Set<string>();

  for (const directId of directTenantIds) {
    let currentId: string | null | undefined = directId;
    while (currentId != null && !visited.has(currentId)) {
      visited.add(currentId);
      const parentId: string | null | undefined = parentIdById.get(currentId);
      if (parentId != null && parentIdById.has(parentId)) ancestors.add(parentId);
      currentId = parentId;
    }
  }

  // A direct tenant can also be the ancestor of another direct tenant: it is already in
  // `dTenants`, so it does not belong here.
  for (const directId of direct) ancestors.delete(directId);

  return [...ancestors];
};
