/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { iamOmitAvatarFromRows } from '@app/iam/shared/index.js';
import { IamPaginateUsersService } from '@app/iam/user/application/paginate/iam-paginate-users.service.js';
import { IamUserFieldSchema } from '@app/iam/user/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamPaginateUsersHandler {
  constructor(private readonly paginateService: IamPaginateUsersService) {}

  @Format(IamUserFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    const pagination = await this.paginateService.main(queryStatement, constraint, handlerMeta);

    // A page must not carry the photos: the Query DSL has no projection to leave them out.
    return { ...pagination, rows: iamOmitAvatarFromRows(pagination.rows, ['avatar']) };
  }
}
