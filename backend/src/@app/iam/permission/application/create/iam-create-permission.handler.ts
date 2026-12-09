/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { IamAccount, IamCreatePermissionInput, IamPermission } from '@api/graphql.js';
import { IamCreatePermissionService } from '@app/iam/permission/application/create/iam-create-permission.service.js';
import { IamFindPermissionByIdService } from '@app/iam/permission/application/find/iam-find-permission-by-id.service.js';
import { IamPermissionFieldSchema } from '@app/iam/permission/domain/index.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreatePermissionHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreatePermissionService,
    private readonly findByIdService: IamFindPermissionByIdService,
  ) {}

  @EmitEvent('iam.permission.created')
  @ApplySchema({ schema: IamPermissionFieldSchema, operation: 'create' })
  async main(
    payload: IamCreatePermissionInput,
    currentAccount: IamAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<IamPermission> {
    // #region privilege-escalation guard — wiring this new permission to a role transitively
    // hands it to every account holding that role; the caller must already hold the exact name
    // being created before it can attach roles to it.
    const roleIds = [...new Set((payload.roleIds ?? []).filter((id): id is string => Boolean(id)))];
    const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];

    if (
      roleIds.length > 0 &&
      !callerPermissions.includes(IamPermissions.SUDO) &&
      !callerPermissions.includes(payload.name)
    ) {
      throw new ConflictException({
        statusCode: 401,
        message: 'Insufficient permissions to grant this permission',
        translation: 'iam.error.insufficientPermissionGrant',
      });
    }
    // #endregion

    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
