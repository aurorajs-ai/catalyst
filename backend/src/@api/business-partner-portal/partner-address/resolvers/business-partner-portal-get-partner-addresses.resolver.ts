/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { BusinessPartnerPortalPartnerAddress } from '@api/graphql.js';
import { BusinessPartnerPortalGetPartnerAddressesHandler } from '@app/business-partner-portal/partner-address/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerAddress.get')
export class BusinessPartnerPortalGetPartnerAddressesResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetPartnerAddressesHandler) {}

  @Query('businessPartnerPortalGetPartnerAddresses')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ): Promise<BusinessPartnerPortalPartnerAddress[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
