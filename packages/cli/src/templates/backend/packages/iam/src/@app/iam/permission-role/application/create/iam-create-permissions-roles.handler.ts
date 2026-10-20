/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamAccount, IamCreatePermissionRoleInput } from '@api/graphql.js';
import { IamCreatePermissionsRolesService } from '@app/iam/permission-role/application/create/iam-create-permissions-roles.service.js';
import { IamPermissionRoleFieldSchema } from '@app/iam/permission-role/domain/index.js';
import { IamGetPermissionsService } from '@app/iam/permission/index.js';
import { IamPermissions } from '@app/iam/shared/index.js';
import { ApplySchema, Arr, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { ConflictException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreatePermissionsRolesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreatePermissionsRolesService,
    private readonly getPermissionsService: IamGetPermissionsService,
  ) {}

  /**
   * @rule BR-IAM-ROLE-003 — every row inserted here grants its permission to the role, so a
   * caller without `iam.sudo` may only grant permissions it holds itself.
   */
  @EmitEvent('iam.permissionRole.created', { returnInputPayload: true })
  @ApplySchema({ schema: IamPermissionRoleFieldSchema, operation: 'create' })
  async main(
    payload: IamCreatePermissionRoleInput[],
    currentAccount: IamAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];
    const callerHasSudo = callerPermissions.includes(IamPermissions.SUDO);
    const permissionIds = [
      ...new Set(payload.map((row) => row.permissionId).filter((id): id is string => Boolean(id))),
    ];

    // #region privilege-escalation guard (every inserted row is an addition)
    if (!callerHasSudo && permissionIds.length > 0) {
      const permissions = await this.getPermissionsService.main({
        where: { id: { in: permissionIds } },
      } satisfies QueryStatement);

      // Fail closed: an id that resolves to nothing is still written to the pivot table (no FK on
      // `iam_permission_role`) and becomes a real grant the moment that permission is seeded
      // later — seed ids are deterministic uuidv5, so this is not a hypothetical.
      if (
        permissions.length < permissionIds.length ||
        !Arr.contained(
          permissions.map((permission) => permission.name),
          callerPermissions,
        )
      ) {
        throw new ConflictException({
          statusCode: 401,
          message: 'Insufficient permissions to grant these permissions to the role',
          translation: 'iam.error.insufficientRolePermissions',
        });
      }
    }
    // #endregion

    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
