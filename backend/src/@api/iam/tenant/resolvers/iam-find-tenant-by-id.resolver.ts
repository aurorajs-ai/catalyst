/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant.module.yaml
 */
import { IamTenant } from '@api/graphql.js';
import { IamFindTenantByIdHandler } from '@app/iam/tenant/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.tenant.get')
export class IamFindTenantByIdResolver {
  constructor(private readonly handler: IamFindTenantByIdHandler) {}

  @Query('iamFindTenantById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamTenant> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
