/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import { BusinessPartnerPortalExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalGetExtractionFieldsHandler } from '@app/business-partner-portal/extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.extractionField.get')
export class BusinessPartnerPortalGetExtractionFieldsResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetExtractionFieldsHandler) {}

  @Query('businessPartnerPortalGetExtractionFields')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalExtractionField[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
