/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/business-partner.aurora.yaml
 */
import { BusinessPartnerPortalBusinessPartner } from '@api/graphql';
import { BusinessPartnerPortalFindBusinessPartnerByIdHandler } from '@app/business-partner-portal/business-partner';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.businessPartner.get')
export class BusinessPartnerPortalFindBusinessPartnerByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalFindBusinessPartnerByIdHandler) {}

  @Query('businessPartnerPortalFindBusinessPartnerById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalBusinessPartner> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
