/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamSequelizePermissionRoleRepository } from '@app/iam/permission-role';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamDeletePermissionRoleByIdService {
  constructor(private readonly repository: IamSequelizePermissionRoleRepository) {}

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
        permissionId: permissionId.value,
        roleId: roleId.value,
      },
    });

    await this.repository.deleteById(undefined, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
      findArguments: {
        permissionId: permissionRole.permissionId.value,
        roleId: permissionRole.roleId.value,
      },
    });
  }
}
