/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app-account.aurora.yaml
 */
import { HubAppAccount, HubUpdateAppAccountByIdInput } from '@api/graphql';
import { HubUpdateAppAccountByIdHandler } from '@app/hub/app-account';
import { Auth } from '@aurora/decorators';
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
