/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerAddressInput,
  BusinessPartnerPortalPartnerAddress,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePartnerAddressHandler } from '@app/business-partner-portal/partner-address/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerAddress.create')
export class BusinessPartnerPortalCreatePartnerAddressResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreatePartnerAddressHandler) {}

  @Mutation('businessPartnerPortalCreatePartnerAddress')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreatePartnerAddressInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPartnerAddress> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
