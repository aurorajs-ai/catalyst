/**
 * @aurora-catalyst-generated
 * @source cliter/iam/role-account.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { IamPaginateRolesAccountsHandler } from '@app/iam/role-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.roleAccount.get')
export class IamPaginateRolesAccountsResolver {
  constructor(private readonly handler: IamPaginateRolesAccountsHandler) {}

  @Query('iamPaginateRolesAccounts')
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
