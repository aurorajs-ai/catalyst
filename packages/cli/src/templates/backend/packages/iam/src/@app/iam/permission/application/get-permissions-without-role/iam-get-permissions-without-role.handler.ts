/**
 * Hand-written diagnostic read — no `additionalApis` entry in
 * cliter/iam/permission.aurora.yaml declares it. Mirrors the hand-written non-CRUD
 * precedent at @app/iam/role/application/inherit-permissions-role/
 * iam-inherit-permissions-role-role.handler.ts (folder-per-operation, injected sibling
 * service, no controller/resolver wired — this handler is consumed by the
 * backend/scripts/iam/permissions-without-role.ts diagnostic script, not by an endpoint).
 *
 * WHY reuse IamGetPermissionsService instead of a new repository method: the Aurora Query
 * DSL has no "empty many-to-many" operator, so there is no `where` clause that expresses
 * "roles is empty" directly. Eager-loading `roles` (and `boundedContext`, to group the
 * result) via the existing read and filtering in memory avoids adding a new repository/port
 * method to satisfy a single diagnostic — see catalyst-project-structure's YAGNI guidance.
 */
import { IamGetPermissionsService } from '@app/iam/permission/application/get/iam-get-permissions.service.js';
import { QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

export interface IamPermissionsWithoutRoleGroup {
  boundedContextName: string;
  permissionNames: string[];
}

/**
 * Shape the grouping logic needs — deliberately narrower than the full `IamPermission`
 * GraphQL type so `backend/scripts/iam/permissions-without-role.ts` can feed it rows built
 * from a direct Drizzle read (no repository/DI graph) without duplicating this decision.
 */
export interface IamPermissionWithRolesAndBoundedContext {
  name: string;
  boundedContext?: { name?: string | null } | null;
  roles?: unknown[] | null;
}

/**
 * Pure — no DI, no I/O. Exported so the script can reuse the SAME "no role assigned"
 * decision the handler below is tested against, instead of re-implementing it against a
 * differently-shaped read.
 */
export function groupIamPermissionsWithoutRoleByBoundedContext(
  permissions: IamPermissionWithRolesAndBoundedContext[],
): IamPermissionsWithoutRoleGroup[] {
  // Map preserves first-seen order of bounded contexts, which follows the
  // read's own order — good enough for a diagnostic, no sort requirement given.
  const permissionNamesByBoundedContext = new Map<string, string[]>();
  for (const permission of permissions) {
    if ((permission.roles ?? []).length > 0) {
      continue;
    }

    const boundedContextName = permission.boundedContext?.name ?? 'unknown';
    const permissionNames = permissionNamesByBoundedContext.get(boundedContextName) ?? [];
    permissionNames.push(permission.name);
    permissionNamesByBoundedContext.set(boundedContextName, permissionNames);
  }

  return Array.from(permissionNamesByBoundedContext.entries()).map(
    ([boundedContextName, permissionNames]) => ({ boundedContextName, permissionNames }),
  );
}

@Injectable()
export class IamGetPermissionsWithoutRoleHandler {
  constructor(private readonly getPermissionsService: IamGetPermissionsService) {}

  async main(): Promise<IamPermissionsWithoutRoleGroup[]> {
    const permissions = await this.getPermissionsService.main({
      relations: { roles: true, boundedContext: true },
    } satisfies QueryStatement);

    return groupIamPermissionsWithoutRoleByBoundedContext(permissions);
  }
}
