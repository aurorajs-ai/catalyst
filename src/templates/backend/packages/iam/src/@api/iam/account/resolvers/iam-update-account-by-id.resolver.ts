/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { IamAccount, IamUpdateAccountByIdInput } from '@api/graphql';
import { IamUpdateAccountByIdHandler } from '@app/iam/account';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.account.update')
export class IamUpdateAccountByIdResolver {
  constructor(private readonly handler: IamUpdateAccountByIdHandler) {}

  @Mutation('iamUpdateAccountById')
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Args('payload') payload: IamUpdateAccountByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamAccount> {
    return await this.handler.main(currentAccount, payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
