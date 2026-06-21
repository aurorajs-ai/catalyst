/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { HubPaginateAppsAccountsHandler } from '@app/hub/app-account';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('hub.appAccount.get')
export class HubPaginateAppsAccountsResolver {
  constructor(private readonly handler: HubPaginateAppsAccountsHandler) {}

  @Query('hubPaginateAppsAccounts')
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
