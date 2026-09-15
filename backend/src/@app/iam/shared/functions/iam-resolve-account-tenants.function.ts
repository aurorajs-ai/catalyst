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
    // Index once so the walk below never rescans the full row list per queue entry — see
    // the module doc: the visited set (`resolved`) still stops cycles and self-parents.
    const childIdsByParentId = new Map<string, string[]>();
    for (const tenant of tenants) {
      if (tenant.parentId == null) continue;
      const siblings = childIdsByParentId.get(tenant.parentId);
      if (siblings) {
        siblings.push(tenant.id);
      } else {
        childIdsByParentId.set(tenant.parentId, [tenant.id]);
      }
    }

    for (const tenantId of tenantIds) {
      const queue: string[] = [tenantId];
      let readIndex = 0;
      while (readIndex < queue.length) {
        const currentId = queue[readIndex];
        readIndex += 1;
        for (const childId of childIdsByParentId.get(currentId) ?? []) {
          if (!resolved.has(childId)) {
            resolved.add(childId);
            queue.push(childId);
          }
        }
      }
    }
  }

  return [...resolved];
};
