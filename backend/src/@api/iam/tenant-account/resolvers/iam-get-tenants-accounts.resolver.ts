/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamTenantAccount } from '@api/graphql.js';
import { IamGetTenantsAccountsHandler } from '@app/iam/tenant-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.tenantAccount.get')
export class IamGetTenantsAccountsResolver {
  constructor(private readonly handler: IamGetTenantsAccountsHandler) {}

  @Query('iamGetTenantsAccounts')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamTenantAccount[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
