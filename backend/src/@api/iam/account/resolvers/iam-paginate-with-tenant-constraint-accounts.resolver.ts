/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamPaginateWithTenantConstraintAccountsHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.account.get')
export class IamPaginateWithTenantConstraintAccountsResolver {
  constructor(private readonly handler: IamPaginateWithTenantConstraintAccountsHandler) {}

  @Query('iamPaginateWithTenantConstraintAccounts')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamAccount[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
