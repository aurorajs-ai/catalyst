/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { BusinessPartnerPortalLegalEntityExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalGetLegalEntityExtractionFieldsHandler } from '@app/business-partner-portal/legal-entity-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.legalEntityExtractionField.get')
export class BusinessPartnerPortalGetLegalEntityExtractionFieldsResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalGetLegalEntityExtractionFieldsHandler,
  ) {}

  @Query('businessPartnerPortalGetLegalEntityExtractionFields')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalLegalEntityExtractionField[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
