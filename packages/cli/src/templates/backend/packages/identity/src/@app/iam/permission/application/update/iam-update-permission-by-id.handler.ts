/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { IamAccount, IamPermission, IamRole, IamUpdatePermissionByIdInput } from '@api/graphql.js';
import { IamFindPermissionByIdService } from '@app/iam/permission/application/find/iam-find-permission-by-id.service.js';
import { IamUpdatePermissionByIdService } from '@app/iam/permission/application/update/iam-update-permission-by-id.service.js';
import { IamPermissionFieldSchema } from '@app/iam/permission/domain/index.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdatePermissionByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: IamUpdatePermissionByIdService,
    private readonly findByIdService: IamFindPermissionByIdService,
  ) {}

  @EmitEvent('iam.permission.updated')
  @ApplySchema({ schema: IamPermissionFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdatePermissionByIdInput,
    currentAccount: IamAccount,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamPermission> {
    // The `roles` relation is mandatory for the escalation guard below, whatever the caller's
    // own constraint asks for — merged in rather than overwritten, so a tenant-scoped
    // constraint still narrows this read exactly as it narrows the final response.
    const permission = await this.findByIdService.main(
      payload.id,
      {
        ...constraint,
        relations: { ...constraint?.relations, roles: true },
      } satisfies QueryStatement,
      handlerMeta,
    );

    if (!permission) {
      throw new NotFoundException(`IamPermission with id: ${payload.id}, not found`);
    }

    // #region privilege-escalation guard — wiring a NEW role to this permission, or renaming it,
    // transitively hands the RESULTING name to every account holding that role (or already
    // holding the permission); the caller must already hold the resulting name itself.
    const existingRoleIds = (permission.roles ?? [])
      .filter((role): role is IamRole => role !== null && role !== undefined)
      .map((role) => role.id);

    const nextRoleIds = Array.isArray(payload.roleIds)
      ? [...new Set(payload.roleIds.filter((id): id is string => Boolean(id)))]
      : undefined;
    const addedRoleIds = (nextRoleIds ?? []).filter((id) => !existingRoleIds.includes(id));

    const isRenaming = payload.name !== undefined && payload.name !== permission.name;
    const resultingName = payload.name ?? permission.name;

    const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];

    if (
      (addedRoleIds.length > 0 || isRenaming) &&
      !callerPermissions.includes(IamPermissions.SUDO) &&
      !callerPermissions.includes(resultingName)
    ) {
      throw new ConflictException({
        statusCode: 401,
        message: 'Insufficient permissions to grant this permission',
        translation: 'iam.error.insufficientPermissionGrant',
      });
    }
    // #endregion

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, permission);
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
