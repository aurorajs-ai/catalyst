/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubCreateAppAccountInput } from '@api/graphql.js';
import { HubCreateAppsAccountsHandler } from '@app/hub/app-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('hub.appAccount.create')
export class HubCreateAppsAccountsResolver {
  constructor(private readonly handler: HubCreateAppsAccountsHandler) {}

  @Mutation('hubCreateAppsAccounts')
  async main(
    @Args('payload') payload: HubCreateAppAccountInput[],
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
