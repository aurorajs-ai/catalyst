/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { BusinessPartnerPortalUpdatePartnerAddressByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalUpdateByIdPartnerAddressTenantHandler } from '@app/business-partner-portal/partner-address/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerAddress.update')
export class BusinessPartnerPortalUpdateByIdPartnerAddressTenantResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdateByIdPartnerAddressTenantHandler,
  ) {}

  @Mutation('businessPartnerPortalUpdateByIdPartnerAddressTenant')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdatePartnerAddressByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
