/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { IamPaginateAccountsService } from '@app/iam/account/application/paginate/iam-paginate-accounts.service.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { iamOmitAvatarFromRows } from '@app/iam/shared/index.js';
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
    const pagination = await this.paginateService.main(queryStatement, constraint, handlerMeta);

    // A page must not carry the photos of the `user` relation: the Query DSL has no projection.
    return { ...pagination, rows: iamOmitAvatarFromRows(pagination.rows, ['user', 'avatar']) };
  }
}
