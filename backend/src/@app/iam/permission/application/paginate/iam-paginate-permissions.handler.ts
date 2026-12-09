/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/permission.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { IamPaginatePermissionsService } from '@app/iam/permission/application/paginate/iam-paginate-permissions.service.js';
import { IamPermissionFieldSchema } from '@app/iam/permission/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamPaginatePermissionsHandler {
  constructor(private readonly paginateService: IamPaginatePermissionsService) {}

  @Format(IamPermissionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
