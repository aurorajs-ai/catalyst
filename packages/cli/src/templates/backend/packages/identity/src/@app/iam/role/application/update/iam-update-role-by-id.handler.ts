/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { IamAccount, IamPermission, IamRole, IamUpdateRoleByIdInput } from '@api/graphql.js';
import { IamGetPermissionsService } from '@app/iam/permission/index.js';
import { IamFindRoleByIdService } from '@app/iam/role/application/find/iam-find-role-by-id.service.js';
import { IamUpdateRoleByIdService } from '@app/iam/role/application/update/iam-update-role-by-id.service.js';
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import {
  ApplySchema,
  Arr,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateRoleByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: IamUpdateRoleByIdService,
    private readonly findByIdService: IamFindRoleByIdService,
    private readonly getPermissionsService: IamGetPermissionsService,
  ) {}

  /**
   * @rule BR-IAM-ROLE-004
   */
  @EmitEvent('iam.role.updated')
  @ApplySchema({ schema: IamRoleFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdateRoleByIdInput,
    currentAccount: IamAccount,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamRole> {
    // The `permissions` relation is mandatory for the escalation guards below, whatever the
    // caller's own constraint asks for — merged in rather than overwritten, so a tenant-scoped
    // constraint still narrows this read exactly as it narrows the final response. `accounts`
    // joins in only when this update actually touches `accountIds` — a plain rename has no
    // reason to load every account already attached to the role.
    const role = await this.findByIdService.main(
      payload.id,
      {
        ...constraint,
        relations: {
          ...constraint?.relations,
          permissions: true,
          ...(Array.isArray(payload.accountIds) ? { accounts: true } : {}),
        },
      } satisfies QueryStatement,
      handlerMeta,
    );

    if (!role) {
      throw new NotFoundException(`IamRole with id: ${payload.id}, not found`);
    }

    const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];
    const callerHasSudo = callerPermissions.includes(IamPermissions.SUDO);

    const existingPermissions = (role.permissions ?? []).filter(
      (permission): permission is IamPermission => permission !== null && permission !== undefined,
    );
    const existingPermissionIds = existingPermissions.map((permission) => permission.id);
    const existingAccountIds = (role.accounts ?? [])
      .filter((account): account is IamAccount => account !== null && account !== undefined)
      .map((account) => account.id);

    const nextPermissionIds = Array.isArray(payload.permissionIds)
      ? [...new Set(payload.permissionIds.filter((id): id is string => Boolean(id)))]
      : undefined;
    const addedPermissionIds = (nextPermissionIds ?? []).filter(
      (id) => !existingPermissionIds.includes(id),
    );

    const nextAccountIds = Array.isArray(payload.accountIds)
      ? [...new Set(payload.accountIds.filter((id): id is string => Boolean(id)))]
      : undefined;
    const addedAccountIds = (nextAccountIds ?? []).filter((id) => !existingAccountIds.includes(id));

    // #region resolve the touched permissions once, shared by both guards below
    // A single fetch of the FULL `nextPermissionIds` set covers both: the delta guard needs the
    // names of just the ADDED subset (filtered out of this same result below), and the
    // accountIds guard needs the names of the role's FULL resulting permission set — fetching
    // once avoids two round trips for the same ids.
    let resolvedPermissions: IamPermission[] = [];
    const needsPermissionLookup =
      !callerHasSudo &&
      nextPermissionIds !== undefined &&
      nextPermissionIds.length > 0 &&
      (addedPermissionIds.length > 0 || addedAccountIds.length > 0);

    if (needsPermissionLookup) {
      resolvedPermissions = await this.getPermissionsService.main({
        where: { id: { in: nextPermissionIds } },
      } satisfies QueryStatement);
    }
    // #endregion

    // #region privilege-escalation guard (delta: only permissions this update ADDS)
    if (addedPermissionIds.length > 0 && !callerHasSudo) {
      const addedPermissions = resolvedPermissions.filter((permission) =>
        addedPermissionIds.includes(permission.id),
      );

      // Fail closed with the domain 401: the FK on `iam_permission_role` would reject an
      // unknown id, but the role repository inserts pivot rows in a try/catch that only logs,
      // so without this guard the failed insert would also skip the removals the update asks for,
      // while the caller gets a success.
      if (addedPermissions.length < addedPermissionIds.length) {
        throw new ConflictException({
          statusCode: 401,
          message: 'Insufficient permissions to grant these permissions to the role',
          translation: 'iam.error.insufficientRolePermissions',
        });
      }

      const addedPermissionNames = addedPermissions.map((permission) => permission.name);

      if (!Arr.contained(addedPermissionNames, callerPermissions)) {
        throw new ConflictException({
          statusCode: 401,
          message: 'Insufficient permissions to grant these permissions to the role',
          translation: 'iam.error.insufficientRolePermissions',
        });
      }
    }
    // #endregion

    // #region privilege-escalation guard — accountIds (attaching an account hands it every RESULTING permission)
    if (addedAccountIds.length > 0 && !callerHasSudo) {
      const resultingPermissionNames =
        nextPermissionIds !== undefined
          ? resolvedPermissions.map((permission) => permission.name)
          : existingPermissions.map((permission) => permission.name);

      if (
        resultingPermissionNames.length > 0 &&
        !Arr.contained(resultingPermissionNames, callerPermissions)
      ) {
        throw new ConflictException({
          statusCode: 401,
          message: 'Insufficient permissions to attach these accounts to the role',
          translation: 'iam.error.insufficientPermissions',
        });
      }
    }
    // #endregion

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, role);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
