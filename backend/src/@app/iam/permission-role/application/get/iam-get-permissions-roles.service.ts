/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamPermissionRole } from '@api/graphql';
import { IamSequelizePermissionRoleRepository } from '@app/iam/permission-role';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamGetPermissionsRolesService {
  constructor(private readonly repository: IamSequelizePermissionRoleRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamPermissionRole[]> {
    return await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
