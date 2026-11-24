/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccount } from '@api/graphql.js';
import { HubDeleteAppAccountByIdHandler } from '@app/hub/app-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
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
