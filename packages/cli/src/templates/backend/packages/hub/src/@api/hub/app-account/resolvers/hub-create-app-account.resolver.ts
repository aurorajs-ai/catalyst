/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccount, HubCreateAppAccountInput } from '@api/graphql.js';
import { HubCreateAppAccountHandler } from '@app/hub/app-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('hub.appAccount.create')
export class HubCreateAppAccountResolver {
  constructor(private readonly handler: HubCreateAppAccountHandler) {}

  @Mutation('hubCreateAppAccount')
  async main(
    @Args('payload') payload: HubCreateAppAccountInput,
    @Timezone() timezone?: string,
  ): Promise<HubAppAccount> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
