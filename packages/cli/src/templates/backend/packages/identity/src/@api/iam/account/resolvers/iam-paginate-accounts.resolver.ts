/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { IamPaginateAccountsHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.account.get')
export class IamPaginateAccountsResolver {
  constructor(private readonly handler: IamPaginateAccountsHandler) {}

  @Query('iamPaginateAccounts')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
