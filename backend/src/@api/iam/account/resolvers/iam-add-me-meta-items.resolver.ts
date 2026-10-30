import { IamAccount, IamMeMetaItemsInput } from '@api/graphql.js';
import { IamAddMeMetaItemsHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth()
export class IamAddMeMetaItemsResolver {
  constructor(private readonly handler: IamAddMeMetaItemsHandler) {}

  @Mutation('iamAddMeMetaItems')
  async main(
    @Args('payload') payload: IamMeMetaItemsInput,
    @CurrentAccount() currentAccount: IamAccount,
    @Timezone() timezone?: string,
  ): Promise<unknown[]> {
    return await this.handler.main(payload, currentAccount, { timezone });
  }
}
