/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tenant.aurora.yaml
 */
import { IamAccount, IamTenant, IamUpdateTenantsInput } from '@api/graphql.js';
import { IamUpdateTenantsHandler } from '@app/iam/tenant/index.js';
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
@Auth('iam.tenant.update')
export class IamUpdateTenantsResolver {
  constructor(private readonly handler: IamUpdateTenantsHandler) {}

  @Mutation('iamUpdateTenants')
  async main(
    @Args('payload') payload: IamUpdateTenantsInput,
    @CurrentAccount() currentAccount: IamAccount,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamTenant[]> {
    return await this.handler.main(payload, currentAccount, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
