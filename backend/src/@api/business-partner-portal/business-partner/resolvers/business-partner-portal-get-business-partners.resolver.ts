/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import { BusinessPartnerPortalBusinessPartner } from '@api/graphql';
import { BusinessPartnerPortalGetBusinessPartnersHandler } from '@app/business-partner-portal/business-partner';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.businessPartner.get')
export class BusinessPartnerPortalGetBusinessPartnersResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetBusinessPartnersHandler) {}

  @Query('businessPartnerPortalGetBusinessPartners')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalBusinessPartner[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
