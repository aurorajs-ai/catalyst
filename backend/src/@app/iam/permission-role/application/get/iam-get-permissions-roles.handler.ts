/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission-role.module.yaml
 */
import { IamPermissionRole } from '@api/graphql.js';
import { IamGetPermissionsRolesService } from '@app/iam/permission-role/application/get/iam-get-permissions-roles.service.js';
import { IamPermissionRoleFieldSchema } from '@app/iam/permission-role/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamGetPermissionsRolesHandler {
  constructor(private readonly getService: IamGetPermissionsRolesService) {}

  @Format(IamPermissionRoleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamPermissionRole[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
