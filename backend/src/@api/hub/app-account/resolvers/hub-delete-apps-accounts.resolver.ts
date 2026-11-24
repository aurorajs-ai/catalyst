/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccount } from '@api/graphql.js';
import { HubDeleteAppsAccountsHandler } from '@app/hub/app-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('hub.appAccount.delete')
export class HubDeleteAppsAccountsResolver {
  constructor(private readonly handler: HubDeleteAppsAccountsHandler) {}

  @Mutation('hubDeleteAppsAccounts')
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
