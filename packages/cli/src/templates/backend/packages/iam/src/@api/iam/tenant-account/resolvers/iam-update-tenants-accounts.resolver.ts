/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamAccount, IamTenantAccount, IamUpdateTenantsAccountsInput } from '@api/graphql.js';
import { IamUpdateTenantsAccountsHandler } from '@app/iam/tenant-account/index.js';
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
@Auth('iam.tenantAccount.update')
export class IamUpdateTenantsAccountsResolver {
  constructor(private readonly handler: IamUpdateTenantsAccountsHandler) {}

  @Mutation('iamUpdateTenantsAccounts')
  async main(
    @Args('payload') payload: IamUpdateTenantsAccountsInput,
    @CurrentAccount() currentAccount: IamAccount,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamTenantAccount[]> {
    return await this.handler.main(payload, currentAccount, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
