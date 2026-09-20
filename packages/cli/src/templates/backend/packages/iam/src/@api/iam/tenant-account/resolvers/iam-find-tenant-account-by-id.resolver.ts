/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant-account.aurora.yaml
 */
import { IamTenantAccount } from '@api/graphql.js';
import { IamFindTenantAccountByIdHandler } from '@app/iam/tenant-account/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.tenantAccount.get')
export class IamFindTenantAccountByIdResolver {
  constructor(private readonly handler: IamFindTenantAccountByIdHandler) {}

  @Query('iamFindTenantAccountById')
  async main(
    @Args('tenantId') tenantId: string,
    @Args('accountId') accountId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamTenantAccount> {
    return await this.handler.main(tenantId, accountId, constraint, {
      timezone,
    });
  }
}
