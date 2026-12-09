/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamMeAvatarAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth()
export class IamMeAvatarAccountResolver {
  constructor(private readonly handler: IamMeAvatarAccountHandler) {}

  @Query('iamMeAvatarAccount')
  async main(@CurrentAccount() currentAccount: IamAccount): Promise<string | null> {
    return await this.handler.main(currentAccount);
  }
}
