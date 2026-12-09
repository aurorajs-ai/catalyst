/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { IamPermission } from '@api/graphql.js';
import { IamGetPermissionsService } from '@app/iam/permission/application/get/iam-get-permissions.service.js';
import { IamPermissionFieldSchema } from '@app/iam/permission/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamGetPermissionsHandler {
  constructor(private readonly getService: IamGetPermissionsService) {}

  @Format(IamPermissionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamPermission[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
