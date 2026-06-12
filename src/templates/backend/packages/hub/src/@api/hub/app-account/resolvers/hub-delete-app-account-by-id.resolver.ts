/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccount } from '@api/graphql';
import { HubDeleteAppAccountByIdHandler } from '@app/hub/app-account';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('hub.appAccount.delete')
export class HubDeleteAppAccountByIdResolver {
  constructor(private readonly handler: HubDeleteAppAccountByIdHandler) {}

  @Mutation('hubDeleteAppAccountById')
  async main(
    @Args('appId') appId: string,
    @Args('accountId') accountId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<HubAppAccount> {
    return await this.handler.main(appId, accountId, constraint, {
      timezone,
    });
  }
}
