/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount, IamUpdateAccountByIdInput } from '@api/graphql.js';
import { IamUpdateAccountByIdHandler } from '@app/iam/account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  QueryStatement,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.account.update')
export class IamUpdateAccountByIdResolver {
  constructor(private readonly handler: IamUpdateAccountByIdHandler) {}

  @Mutation('iamUpdateAccountById')
  async main(
    @Args('payload') payload: IamUpdateAccountByIdInput,
    @CurrentAccount() currentAccount: IamAccount,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamAccount> {
    return await this.handler.main(payload, currentAccount, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
