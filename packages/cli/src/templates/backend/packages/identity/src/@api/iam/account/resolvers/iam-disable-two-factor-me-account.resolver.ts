/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamDisableTwoFactorMeAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth()
export class IamDisableTwoFactorMeAccountResolver {
  constructor(private readonly handler: IamDisableTwoFactorMeAccountHandler) {}

  @Mutation('iamDisableTwoFactorMeAccount')
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Args('code') code?: string,
    @Args('recoveryCode') recoveryCode?: string,
  ): Promise<boolean> {
    return await this.handler.main({ code, recoveryCode }, currentAccount);
  }
}
