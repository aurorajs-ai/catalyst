/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { IamPaginateAccountsService } from '@app/iam/account/application/paginate/iam-paginate-accounts.service.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamPaginateAccountsHandler {
  constructor(private readonly paginateService: IamPaginateAccountsService) {}

  @Format(IamAccountFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
