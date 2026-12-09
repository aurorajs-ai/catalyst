/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { IamDeleteAccountByIdHandler } from '@app/iam/account/index.js';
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
@Auth('iam.account.delete')
export class IamDeleteAccountByIdResolver {
  constructor(private readonly handler: IamDeleteAccountByIdHandler) {}

  @Mutation('iamDeleteAccountById')
  async main(
    @Args('id') id: string,
    @CurrentAccount() currentAccount: IamAccount,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamAccount> {
    return await this.handler.main(id, currentAccount, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
