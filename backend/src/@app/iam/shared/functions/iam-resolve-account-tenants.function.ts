/**
 * Structural subset of `IamTenant` needed to walk the tenant hierarchy — id +
 * parentId only, so a caller can pass raw repository rows without mapping.
 */
export interface IamTenantTreeRow {
  id: string;
  parentId?: string | null;
}

/**
 * Resolves the tenant ids an account's `dTenants` snapshot should carry.
 *
 * With `hasAddChildTenants` false, the direct ids come back unchanged
 * (deduplicated). With it true, every descendant of each direct tenant is
 * added too, walked breadth-first with a visited set. `Obj.getNestedObjectsFromParentId`
 * (`@aurorajs.dev/core-back`) recurses on raw `parentId` links with no cycle
 * guard, so a self-parented or mutually-parented tenant row would recurse
 * forever through it; the visited set here is what makes the walk safe
 * against exactly that, so this function does not delegate to it.
 */
export const iamResolveAccountTenants = (
  tenantIds: string[],
  tenants: IamTenantTreeRow[],
  hasAddChildTenants: boolean,
): string[] => {
  const resolved = new Set<string>(tenantIds);

  if (hasAddChildTenants) {
    for (const tenantId of tenantIds) {
      const queue: string[] = [tenantId];
      while (queue.length > 0) {
        const currentId = queue.shift() as string;
        for (const tenant of tenants) {
          if (tenant.parentId === currentId && !resolved.has(tenant.id)) {
            resolved.add(tenant.id);
            queue.push(tenant.id);
          }
        }
      }
    }
  }

  return [...resolved];
};
