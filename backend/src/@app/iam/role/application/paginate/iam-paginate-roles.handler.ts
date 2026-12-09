/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { IamPaginateRolesService } from '@app/iam/role/application/paginate/iam-paginate-roles.service.js';
import { IamRoleFieldSchema } from '@app/iam/role/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamPaginateRolesHandler {
  constructor(private readonly paginateService: IamPaginateRolesService) {}

  @Format(IamRoleFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
