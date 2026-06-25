/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccount } from '@api/graphql';
import { IamMeAccountHandler } from '@app/iam/account';
import { Auth } from '@aurora/decorators';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth()
export class IamMeAccountResolver {
  constructor(private readonly handler: IamMeAccountHandler) {}

  @Query('iamMeAccount')
  main(@CurrentAccount() currentAccount: IamAccount): IamAccount {
    return this.handler.main(currentAccount);
  }
}
