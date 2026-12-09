/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginatePartnerAddressesHandler } from '@app/business-partner-portal/partner-address/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerAddress.get')
export class BusinessPartnerPortalPaginatePartnerAddressesResolver {
  constructor(private readonly handler: BusinessPartnerPortalPaginatePartnerAddressesHandler) {}

  @Query('businessPartnerPortalPaginatePartnerAddresses')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
