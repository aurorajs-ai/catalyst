/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import {
  BusinessPartnerPortalPartnerAddress,
  BusinessPartnerPortalUpdatePartnerAddressByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdatePartnerAddressByIdHandler } from '@app/business-partner-portal/partner-address/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerAddress.update')
export class BusinessPartnerPortalUpdatePartnerAddressByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdatePartnerAddressByIdHandler) {}

  @Mutation('businessPartnerPortalUpdatePartnerAddressById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdatePartnerAddressByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPartnerAddress> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
