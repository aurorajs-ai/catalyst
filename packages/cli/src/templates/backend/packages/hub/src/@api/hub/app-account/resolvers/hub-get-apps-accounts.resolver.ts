/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccount } from '@api/graphql';
import { HubGetAppsAccountsHandler } from '@app/hub/app-account';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('hub.appAccount.get')
export class HubGetAppsAccountsResolver {
  constructor(private readonly handler: HubGetAppsAccountsHandler) {}

  @Query('hubGetAppsAccounts')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<HubAppAccount[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
