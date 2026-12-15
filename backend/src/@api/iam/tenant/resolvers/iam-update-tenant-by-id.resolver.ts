/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import { IamAccount, IamTenant, IamUpdateTenantByIdInput } from '@api/graphql.js';
import { IamUpdateTenantByIdHandler } from '@app/iam/tenant/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.tenant.update')
export class IamUpdateTenantByIdResolver {
  constructor(private readonly handler: IamUpdateTenantByIdHandler) {}

  @Mutation('iamUpdateTenantById')
  async main(
    @Args('payload') payload: IamUpdateTenantByIdInput,
    @CurrentAccount() currentAccount: IamAccount,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamTenant> {
    return await this.handler.main(payload, currentAccount, constraint, {
      timezone,
    });
  }
}
