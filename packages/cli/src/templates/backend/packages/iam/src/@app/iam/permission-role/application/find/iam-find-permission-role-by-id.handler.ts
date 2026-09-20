/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamPermissionRole } from '@api/graphql.js';
import { IamFindPermissionRoleByIdService } from '@app/iam/permission-role/application/find/iam-find-permission-role-by-id.service.js';
import { IamPermissionRoleFieldSchema } from '@app/iam/permission-role/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindPermissionRoleByIdHandler {
  constructor(private readonly findByIdService: IamFindPermissionRoleByIdService) {}

  @Format(IamPermissionRoleFieldSchema)
  async main(
    permissionId: string,
    roleId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamPermissionRole> {
    const permissionRole = await this.findByIdService.main(
      permissionId,
      roleId,
      constraint,
      handlerMeta,
    );

    if (!permissionRole) {
      throw new NotFoundException(
        `IamPermissionRole with permissionId: ${permissionId}, roleId: ${roleId}, not found`,
      );
    }

    return permissionRole;
  }
}
