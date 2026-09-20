/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamPermissionRole } from '@api/graphql.js';
import { IamDrizzlePermissionRoleRepository } from '@app/iam/permission-role/infrastructure/drizzle/iam-drizzle-permission-role.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamFindPermissionRoleByIdService {
  constructor(private readonly repository: IamDrizzlePermissionRoleRepository) {}

  async main(
    permissionId: string,
    roleId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamPermissionRole> {
    const permissionRole = await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        permissionId: permissionId,
        roleId: roleId,
      },
    });

    return permissionRole;
  }
}
