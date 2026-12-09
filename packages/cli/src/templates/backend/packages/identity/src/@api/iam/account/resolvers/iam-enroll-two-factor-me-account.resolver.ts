/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount, IamTwoFactorEnrollment } from '@api/graphql.js';
import { IamEnrollTwoFactorMeAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth()
export class IamEnrollTwoFactorMeAccountResolver {
  constructor(private readonly handler: IamEnrollTwoFactorMeAccountHandler) {}

  @Mutation('iamEnrollTwoFactorMeAccount')
  async main(@CurrentAccount() currentAccount: IamAccount): Promise<IamTwoFactorEnrollment> {
    return await this.handler.main(currentAccount);
  }
}
