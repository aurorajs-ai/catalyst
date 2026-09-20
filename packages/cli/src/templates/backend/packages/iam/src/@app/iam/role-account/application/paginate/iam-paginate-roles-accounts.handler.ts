/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { IamPaginateRolesAccountsService } from '@app/iam/role-account/application/paginate/iam-paginate-roles-accounts.service.js';
import { IamRoleAccountFieldSchema } from '@app/iam/role-account/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamPaginateRolesAccountsHandler {
  constructor(private readonly paginateService: IamPaginateRolesAccountsService) {}

  @Format(IamRoleAccountFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
