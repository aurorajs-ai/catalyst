/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import { BusinessPartnerPortalPartnerExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalGetPartnerExtractionFieldsHandler } from '@app/business-partner-portal/partner-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerExtractionField.get')
export class BusinessPartnerPortalGetPartnerExtractionFieldsResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetPartnerExtractionFieldsHandler) {}

  @Query('businessPartnerPortalGetPartnerExtractionFields')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPartnerExtractionField[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
