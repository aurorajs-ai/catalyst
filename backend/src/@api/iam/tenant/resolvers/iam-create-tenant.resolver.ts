/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamAccount, IamCreateTenantInput, IamTenant } from '@api/graphql';
import { IamCreateTenantHandler } from '@app/iam/tenant';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.tenant.create')
export class IamCreateTenantResolver {
  constructor(private readonly handler: IamCreateTenantHandler) {}

  @Mutation('iamCreateTenant')
  async main(
    @Args('payload') payload: IamCreateTenantInput,
    @CurrentAccount() currentAccount: IamAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamTenant> {
    return await this.handler.main(payload, currentAccount, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
