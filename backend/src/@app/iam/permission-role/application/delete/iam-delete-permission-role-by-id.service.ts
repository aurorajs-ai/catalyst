/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamDrizzlePermissionRoleRepository } from '@app/iam/permission-role/infrastructure/drizzle/iam-drizzle-permission-role.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamDeletePermissionRoleByIdService {
  constructor(private readonly repository: IamDrizzlePermissionRoleRepository) {}

  async main(
    permissionId: string,
    roleId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const permissionRole = await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        permissionId: permissionId,
        roleId: roleId,
      },
    });

    await this.repository.deleteById(undefined, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
      findArguments: {
        permissionId: permissionRole.permissionId,
        roleId: permissionRole.roleId,
      },
    });
  }
}
