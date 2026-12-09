/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount, IamCreateAccountInput } from '@api/graphql.js';
import { IamCreateAccountHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.account.create')
export class IamCreateAccountResolver {
  constructor(private readonly handler: IamCreateAccountHandler) {}

  @Mutation('iamCreateAccount')
  async main(
    @Args('payload') payload: IamCreateAccountInput,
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
