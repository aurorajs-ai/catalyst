/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamAccount, IamTenantAccount, IamUpdateTenantAccountByIdInput } from '@api/graphql.js';
import { IamUpdateTenantAccountByIdHandler } from '@app/iam/tenant-account/index.js';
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
export class IamUpdateTenantAccountByIdResolver {
  constructor(private readonly handler: IamUpdateTenantAccountByIdHandler) {}

  @Mutation('iamUpdateTenantAccountById')
  async main(
    @Args('payload') payload: IamUpdateTenantAccountByIdInput,
    @CurrentAccount() currentAccount: IamAccount,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamTenantAccount> {
    return await this.handler.main(payload, currentAccount, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
