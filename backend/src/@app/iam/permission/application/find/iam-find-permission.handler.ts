/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { IamPermission } from '@api/graphql.js';
import { IamFindPermissionService } from '@app/iam/permission/application/find/iam-find-permission.service.js';
import { IamPermissionFieldSchema } from '@app/iam/permission/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class IamFindPermissionHandler {
  constructor(private readonly findService: IamFindPermissionService) {}

  @Format(IamPermissionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamPermission> {
    const permission = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!permission) {
      throw new NotFoundException(`IamPermission not found`);
    }

    return permission;
  }
}
