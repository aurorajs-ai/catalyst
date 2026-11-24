/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app-account.module.yaml
 */
import { HubAppAccount, HubUpdateAppAccountByIdInput } from '@api/graphql.js';
import { HubUpdateAppAccountByIdHandler } from '@app/hub/app-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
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
