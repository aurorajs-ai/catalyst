/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { IamAccount, IamCreateRoleInput, IamRole } from '@api/graphql.js';
import { IamGetPermissionsService } from '@app/iam/permission/index.js';
import { IamCreateRoleService } from '@app/iam/role/application/create/iam-create-role.service.js';
import { IamFindRoleByIdService } from '@app/iam/role/application/find/iam-find-role-by-id.service.js';
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { ApplySchema, Arr, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreateRoleHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreateRoleService,
    private readonly findByIdService: IamFindRoleByIdService,
    private readonly getPermissionsService: IamGetPermissionsService,
  ) {}

  /**
   * @rule BR-IAM-ROLE-004
   */
  @EmitEvent('iam.role.created')
  @ApplySchema({ schema: IamRoleFieldSchema, operation: 'create' })
  async main(
    payload: IamCreateRoleInput,
    currentAccount: IamAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<IamRole> {
    // #region privilege-escalation guard — on create every permissionIds entry is an addition
    // Also covers `accountIds`: the resulting permission set on create is exactly
    // `permissionIds`, so accountIds cannot grant anything beyond it — assuming `payload.id`
    // carries no pivot rows left over from an earlier, deleted role. `iam_permission_role`
    // cascades on role delete, but `iam_role_account` has no FK, so deleting a role never
    // cleans its account links, and this handler never checks for that leftover state.
    const permissionIds = [
      ...new Set((payload.permissionIds ?? []).filter((id): id is string => Boolean(id))),
    ];
    const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];

    if (permissionIds.length > 0 && !callerPermissions.includes(IamPermissions.SUDO)) {
      const grantedPermissions = await this.getPermissionsService.main({
        where: { id: { in: permissionIds } },
      } satisfies QueryStatement);

      // Fail closed with the domain 401: the FK on `iam_permission_role` would reject an
      // unknown id, but the role repository inserts pivot rows in a try/catch that only logs,
      // so without this guard the caller would get a role with no links and no error.
      if (grantedPermissions.length < permissionIds.length) {
        throw new ConflictException({
          statusCode: 401,
          message: 'Insufficient permissions to grant these permissions to the role',
          translation: 'iam.error.insufficientRolePermissions',
        });
      }

      const grantedPermissionNames = grantedPermissions.map((permission) => permission.name);

      if (!Arr.contained(grantedPermissionNames, callerPermissions)) {
        throw new ConflictException({
          statusCode: 401,
          message: 'Insufficient permissions to grant these permissions to the role',
          translation: 'iam.error.insufficientRolePermissions',
        });
      }
    }
    // #endregion

    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
