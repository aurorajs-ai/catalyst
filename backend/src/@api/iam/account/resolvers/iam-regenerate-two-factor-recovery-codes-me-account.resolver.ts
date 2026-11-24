/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount, IamTwoFactorRecoveryCodes } from '@api/graphql.js';
import { IamRegenerateTwoFactorRecoveryCodesMeAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth()
export class IamRegenerateTwoFactorRecoveryCodesMeAccountResolver {
  constructor(private readonly handler: IamRegenerateTwoFactorRecoveryCodesMeAccountHandler) {}

  @Mutation('iamRegenerateTwoFactorRecoveryCodesMeAccount')
  async main(
    @Args('code') code: string,
    @CurrentAccount() currentAccount: IamAccount,
  ): Promise<IamTwoFactorRecoveryCodes> {
    return await this.handler.main({ code }, currentAccount);
  }
}
