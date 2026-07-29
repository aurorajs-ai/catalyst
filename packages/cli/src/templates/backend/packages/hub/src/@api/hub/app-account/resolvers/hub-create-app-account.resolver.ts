/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccount, HubCreateAppAccountInput } from '@api/graphql';
import { HubCreateAppAccountHandler } from '@app/hub/app-account';
import { Auth } from '@aurora/decorators';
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
