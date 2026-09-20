/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamPermissionRole, IamUpdatePermissionRoleByIdInput } from '@api/graphql.js';
import { IamFindPermissionRoleByIdService } from '@app/iam/permission-role/application/find/iam-find-permission-role-by-id.service.js';
import { IamUpdatePermissionRoleByIdService } from '@app/iam/permission-role/application/update/iam-update-permission-role-by-id.service.js';
import { IamPermissionRoleFieldSchema } from '@app/iam/permission-role/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdatePermissionRoleByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: IamUpdatePermissionRoleByIdService,
    private readonly findByIdService: IamFindPermissionRoleByIdService,
  ) {}

  @EmitEvent('iam.permissionRole.updated')
  @ApplySchema({ schema: IamPermissionRoleFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdatePermissionRoleByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamPermissionRole> {
    const permissionRole = await this.findByIdService.main(
      payload.permissionId,
      payload.roleId,
      constraint,
      handlerMeta,
    );

    if (!permissionRole) {
      throw new NotFoundException(
        `IamPermissionRole with permissionId: ${payload.permissionId}, roleId: ${payload.roleId}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, permissionRole);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        permissionId: payload.permissionId,
        roleId: payload.roleId,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(
      payload.permissionId,
      payload.roleId,
      constraint,
      handlerMeta,
    );
  }
}
