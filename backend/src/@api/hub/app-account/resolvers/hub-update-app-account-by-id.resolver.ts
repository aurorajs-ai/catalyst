/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccount, HubUpdateAppAccountByIdInput } from '@api/graphql';
import { HubUpdateAppAccountByIdHandler } from '@app/hub/app-account';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('hub.appAccount.update')
export class HubUpdateAppAccountByIdResolver {
  constructor(private readonly handler: HubUpdateAppAccountByIdHandler) {}

  @Mutation('hubUpdateAppAccountById')
  async main(
    @Args('payload') payload: HubUpdateAppAccountByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<HubAppAccount> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
