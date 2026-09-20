/**
 * @aurora-catalyst-generated
 * @source cliter/iam/permission-role.aurora.yaml
 */
import { IamPermissionRole } from '@api/graphql.js';
import { IamFindPermissionRoleService } from '@app/iam/permission-role/application/find/iam-find-permission-role.service.js';
import { IamPermissionRoleFieldSchema } from '@app/iam/permission-role/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindPermissionRoleHandler {
  constructor(private readonly findService: IamFindPermissionRoleService) {}

  @Format(IamPermissionRoleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamPermissionRole> {
    const permissionRole = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!permissionRole) {
      throw new NotFoundException(`IamPermissionRole not found`);
    }

    return permissionRole;
  }
}
