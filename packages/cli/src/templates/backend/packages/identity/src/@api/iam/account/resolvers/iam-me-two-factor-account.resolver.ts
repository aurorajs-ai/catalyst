/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount, IamTwoFactorStatus } from '@api/graphql.js';
import { IamMeTwoFactorAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth()
export class IamMeTwoFactorAccountResolver {
  constructor(private readonly handler: IamMeTwoFactorAccountHandler) {}

  @Query('iamMeTwoFactorAccount')
  async main(@CurrentAccount() currentAccount: IamAccount): Promise<IamTwoFactorStatus> {
    return await this.handler.main(currentAccount);
  }
}
