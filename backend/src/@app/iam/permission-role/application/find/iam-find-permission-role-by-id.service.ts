/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamPermissionRole } from '@api/graphql';
import { IamSequelizePermissionRoleRepository } from '@app/iam/permission-role';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamFindPermissionRoleByIdService {
  constructor(private readonly repository: IamSequelizePermissionRoleRepository) {}

  async main(
    permissionId: string,
    roleId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamPermissionRole> {
    return await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        permissionId: permissionId.value,
        roleId: roleId.value,
      },
    });
  }
}
