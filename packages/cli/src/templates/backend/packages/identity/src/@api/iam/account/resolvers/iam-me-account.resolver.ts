/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamMeAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
