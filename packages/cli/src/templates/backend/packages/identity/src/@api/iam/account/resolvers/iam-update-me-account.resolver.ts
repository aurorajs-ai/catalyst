/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount, IamUpdateMeAccountInput } from '@api/graphql.js';
import { IamUpdateMeAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth()
export class IamUpdateMeAccountResolver {
  constructor(private readonly handler: IamUpdateMeAccountHandler) {}

  @Mutation('iamUpdateMeAccount')
  async main(
    @Args('payload') payload: IamUpdateMeAccountInput,
    @CurrentAccount() currentAccount: IamAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamAccount> {
    return await this.handler.main(payload, currentAccount, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
