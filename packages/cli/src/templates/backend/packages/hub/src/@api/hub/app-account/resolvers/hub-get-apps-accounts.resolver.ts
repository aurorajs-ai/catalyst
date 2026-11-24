/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccount } from '@api/graphql.js';
import { HubGetAppsAccountsHandler } from '@app/hub/app-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
